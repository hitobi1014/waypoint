# 1단계: JDK 로 jar 빌드
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app

# 빌드 설정을 먼저 복사해, 소스만 바뀌면 의존성 레이어를 재사용한다
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle gradle
RUN ./gradlew dependencies --no-daemon --quiet > /dev/null

COPY src src
RUN ./gradlew bootJar --no-daemon

# 2단계: 실행에는 JRE 와 jar 만 담는다
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --system --no-create-home app
COPY --from=build /app/build/libs/*.jar app.jar
USER app

# 로그 시각을 한국 시간으로 출력한다
ENV TZ=Asia/Seoul
# 512MB 컨테이너 기준: 힙은 절반만 쓰고 나머지는 metaspace, 스레드 등에 남긴다
# TieredStopAtLevel=1: 가벼운 JIT(C1)만 써서 CPU 가 적은 환경의 기동을 줄인다 (최대 처리량은 낮아진다)
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=50 -XX:+ExitOnOutOfMemoryError -XX:TieredStopAtLevel=1"

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
