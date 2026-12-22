import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock/clock.js';
import {
  BusinessException,
  EntityNotFoundException,
  InvalidInputException,
} from '../common/exception/business.exception.js';
import { ErrorCode } from '../common/exception/error-code.js';
import type { DocumentRow, LabelRow } from '../db/schema/index.js';
import { TransactionManager } from '../db/transaction-manager.js';
import { DocumentLabelRepository } from '../label/document-label.repository.js';
import { sortLabelsByName, toLabelResponse, type LabelResponse } from '../label/dto/label.response.js';
import { LabelRepository } from '../label/label.repository.js';
import { MilestoneRepository } from '../milestone/milestone.repository.js';
import { ProjectRepository } from '../project/project.repository.js';
import {
  toDocumentListResponse,
  toDocumentResponse,
  type DocumentListResponse,
  type DocumentResponse,
} from './dto/document.response.js';
import type { CreateDocumentRequest, UpdateDocumentRequest } from './dto/document.schema.js';
import { DocumentRepository } from './document.repository.js';

@Injectable()
export class DocumentService {
  constructor(
    private readonly documents: DocumentRepository,
    private readonly documentLabels: DocumentLabelRepository,
    private readonly labels: LabelRepository,
    private readonly projects: ProjectRepository,
    private readonly milestones: MilestoneRepository,
    private readonly transactions: TransactionManager,
    private readonly clock: Clock,
  ) {}

  /** 문서 목록. 문서 수와 상관없이 쿼리는 고정이다 (프로젝트 확인, 문서, 문서-라벨, 라벨, 마일스톤). N+1 이 없다 */
  getDocuments(projectId: number, milestoneId?: number): Promise<DocumentListResponse[]> {
    return this.transactions.run(
      async () => {
        await this.requireProject(projectId);
        const documents = await this.documents.findSummaries(projectId, milestoneId);
        if (documents.length === 0) return [];

        const labelIdsByDocument = await this.documentLabels.findLabelIdsByDocumentIds(documents.map((d) => d.id));
        const labelById = new Map(
          (await this.labels.findByIds([...new Set([...labelIdsByDocument.values()].flat())])).map((label) => [
            label.id,
            label,
          ]),
        );
        const milestoneTitles = new Map(
          (
            await this.milestones.findActiveByIds([
              ...new Set(documents.flatMap((d) => (d.milestoneId === null ? [] : [d.milestoneId]))),
            ])
          ).map((milestone) => [milestone.id, milestone.title]),
        );

        return documents.map((document) =>
          toDocumentListResponse(
            document,
            document.milestoneId === null ? null : (milestoneTitles.get(document.milestoneId) ?? null),
            this.toLabelResponses((labelIdsByDocument.get(document.id) ?? []).flatMap((id) => labelById.get(id) ?? [])),
          ),
        );
      },
      { readOnly: true },
    );
  }

  getDocument(id: number): Promise<DocumentResponse> {
    return this.transactions.run(async () => this.toDetail(await this.requireDocument(id)), { readOnly: true });
  }

  createDocument(request: CreateDocumentRequest): Promise<DocumentResponse> {
    return this.transactions.run(async () => {
      await this.requireProject(request.projectId);
      if (request.milestoneId !== null) await this.validateMilestone(request.milestoneId, request.projectId);
      const labelIds = await this.validatedLabelIds(request.labelIds);

      const document = await this.documents.insert({
        projectId: request.projectId,
        title: request.title,
        content: request.content,
        milestoneId: request.milestoneId,
      });
      await this.documentLabels.insertAll(document.id, labelIds);
      return this.toDetail(document);
    });
  }

  /**
   * 문서 수정 (폼 전체 교체).
   * 요청의 version 이 현재와 다르면 409. 비교를 통과한 뒤 다른 저장이 끼어들어도 조건부 UPDATE 가 0행이 되어 같은 409 다.
   * 바뀐 것이 없으면 아무것도 쓰지 않는다 (version, updated_at 유지). 라벨 연결만 바뀌어도 version 과 updated_at 은 올라간다.
   */
  updateDocument(id: number, request: UpdateDocumentRequest): Promise<DocumentResponse> {
    return this.transactions.run(async () => {
      const document = await this.requireDocument(id);
      if (document.version !== request.version) throw versionConflict();

      if (request.milestoneId !== null) await this.validateMilestone(request.milestoneId, document.projectId);
      const labelIds = await this.validatedLabelIds(request.labelIds);

      const currentIds = await this.documentLabels.findLabelIdsByDocumentId(id);
      const removed = currentIds.filter((labelId) => !labelIds.includes(labelId));
      const added = labelIds.filter((labelId) => !currentIds.includes(labelId));
      const changed =
        removed.length > 0 ||
        added.length > 0 ||
        request.title !== document.title ||
        request.content !== document.content ||
        request.milestoneId !== document.milestoneId;
      if (!changed) return this.toDetail(document);

      // 라벨 연결보다 문서를 먼저 반영한다. 이 UPDATE 가 version 을 검사하며 행을 잠그므로, 동시에 들어온 저장은
      // 라벨을 건드리기 전에 409 가 된다 (순서가 반대면 document_labels PK 중복으로 500 이 난다)
      const updated = await this.documents.updateIfVersion(
        id,
        request.version,
        { title: request.title, content: request.content, milestoneId: request.milestoneId },
        this.clock.now(),
      );
      if (!updated) throw versionConflict();
      await this.documentLabels.deleteAll(id, removed);
      await this.documentLabels.insertAll(id, added);
      return this.toDetail(updated);
    });
  }

  pinDocument(id: number): Promise<DocumentResponse> {
    return this.transactions.run(async () => {
      await this.requireDocument(id);
      await this.documents.pin(id, this.clock.now());
      return this.toDetail(await this.requireDocument(id));
    });
  }

  unpinDocument(id: number): Promise<DocumentResponse> {
    return this.transactions.run(async () => {
      await this.requireDocument(id);
      await this.documents.unpin(id);
      return this.toDetail(await this.requireDocument(id));
    });
  }

  /** soft delete. 라벨 연결은 남겨 두어 복구하면 되살아난다 */
  deleteDocument(id: number): Promise<void> {
    return this.transactions.run(async () => {
      await this.requireDocument(id);
      await this.documents.softDelete(id);
    });
  }

  /** 삭제되지 않은 문서를 복구해도 그대로 성공한다. 프로젝트가 삭제됐으면 404 이며 복구는 롤백된다 */
  restoreDocument(id: number): Promise<DocumentResponse> {
    return this.transactions.run(async () => {
      await this.documents.restore(id);
      return this.toDetail(await this.requireDocument(id));
    });
  }

  /** 삭제되지 않은 문서이고 프로젝트도 살아 있어야 한다 */
  private async requireDocument(id: number): Promise<DocumentRow> {
    const document = await this.documents.findActiveById(id);
    if (!document || !(await this.projects.findActiveById(document.projectId))) {
      throw EntityNotFoundException.document(id);
    }
    return document;
  }

  private async requireProject(projectId: number): Promise<void> {
    if (!(await this.projects.findActiveById(projectId))) throw EntityNotFoundException.project(projectId);
  }

  /** 같은 프로젝트의 (삭제되지 않은) 마일스톤만 연결할 수 있다 */
  private async validateMilestone(milestoneId: number, projectId: number): Promise<void> {
    const milestone = await this.milestones.findActiveById(milestoneId);
    if (!milestone || milestone.projectId !== projectId) {
      throw new InvalidInputException(`같은 프로젝트의 마일스톤만 연결할 수 있습니다. 마일스톤 ID: ${milestoneId}`);
    }
  }

  /** 중복을 제거하고, 없는 라벨이 있으면 404 */
  private async validatedLabelIds(requested: number[] | null): Promise<number[]> {
    const ids = [...new Set(requested ?? [])];
    const found = new Set((await this.labels.findByIds(ids)).map((label) => label.id));
    const missing = ids.find((id) => !found.has(id));
    if (missing !== undefined) throw EntityNotFoundException.label(missing);
    return ids;
  }

  private async toDetail(document: DocumentRow): Promise<DocumentResponse> {
    const labelIds = await this.documentLabels.findLabelIdsByDocumentId(document.id);
    const labels = await this.labels.findByIds(labelIds);
    const milestone =
      document.milestoneId === null ? undefined : await this.milestones.findActiveById(document.milestoneId);
    return toDocumentResponse(document, milestone?.title ?? null, this.toLabelResponses(labels));
  }

  private toLabelResponses(labels: readonly LabelRow[]): LabelResponse[] {
    return sortLabelsByName(labels).map(toLabelResponse);
  }
}

const versionConflict = () => new BusinessException(ErrorCode.DOCUMENT_VERSION_CONFLICT);
