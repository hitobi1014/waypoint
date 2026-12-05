# 1단계: JDK 로 jar 빌드
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# 빌드 설정을 먼저 복사해, 소스만 바뀌면 의존성 레이어를 재사용한다
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle gradle
RUN ./gradlew dependencies --no-daemon --quiet > /dev/null

COPY src src
RUN ./gradlew bootJar --no-daemon

# 2단계: jar 를 풀고, 기동 때 읽는 클래스를 아카이브(CDS)로 만들어 둔다
FROM eclipse-temurin:21-jre AS cds
WORKDIR /build
COPY --from=build /app/build/libs/*.jar app.jar
RUN java -Djarmode=tools -jar app.jar extract --destination /app

# 학습 실행: 컨텍스트를 한 번 띄우고 바로 종료한다. DB 에 접속하지 않으며 환경변수는 더미 값이다
WORKDIR /app
RUN DB_URL=jdbc:postgresql://localhost:5432/training DB_USERNAME=training DB_PASSWORD=training \
    GITHUB_CLIENT_ID=training GITHUB_CLIENT_SECRET=training ALLOWED_GITHUB_IDS=1 FRONTEND_URL=http://localhost \
    java -XX:ArchiveClassesAtExit=app.jsa -XX:TieredStopAtLevel=1 -Dspring.context.exit=onRefresh -jar app.jar \
    --spring.flyway.enabled=false \
    --spring.jpa.hibernate.ddl-auto=none \
    --spring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access=false

# 3단계: 실행에는 JRE, 풀어 놓은 jar, 클래스 아카이브만 담는다
# 아카이브는 만든 JVM, jar 경로와 같아야 쓰이므로 2단계와 같은 이미지와 /app 을 쓴다
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --system --no-create-home app
COPY --from=cds /app ./
USER app

# 로그 시각을 한국 시간으로 출력한다
ENV TZ=Asia/Seoul
# 512MB 컨테이너 기준: 힙은 절반만 쓰고 나머지는 metaspace, 스레드 등에 남긴다
# TieredStopAtLevel=1: 가벼운 JIT(C1)만 써서 CPU 가 적은 환경의 기동을 줄인다 (최대 처리량은 낮아진다)
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=50 -XX:+ExitOnOutOfMemoryError -XX:TieredStopAtLevel=1"

EXPOSE 8080
ENTRYPOINT ["java", "-XX:SharedArchiveFile=app.jsa", "-jar", "app.jar"]
