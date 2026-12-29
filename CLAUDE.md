# CLAUDE.md

このファイルはリポジトリ内のコードを操作する際に Claude Code (claude.ai/code) へのガイダンスを提供します。

## プロジェクト概要

設備点検管理アプリ — 工場の設備点検履歴・期限を管理する Spring Boot REST API。`frontend/` に React/TypeScript フロントエンド（Vite + npm、Node 24）が含まれています。

点検計画や期限については、check_plan_and_history.mdを参照。

## Claude 作業時のルール

オートモードでも以下を必ず守ること。禁止コマンドは `.claude/settings.json` の deny でも制限している。

**禁止事項**
- 本番プロファイル（`EQUIPMENT_ACTIVE_PROFILE=prod`）での起動や、本番環境（AWS RDS / EC2）への接続・操作
- `application-prod.properties`、`.github/workflows/`、`.claude/settings.local.json` の変更
- main ブランチへの直接コミット、`git push`、PR のマージ
- `git reset --hard`、`git clean`、`git branch -D`、`git checkout .` など元に戻せない git 操作
- `docker compose down -v` などの DB ボリューム削除
- 環境変数（`EQUIPMENT_DB_PASSWORD`、`EQUIPMENT_MAIL_PASSWORD` など）や秘密情報の表示・出力
- deny ルールを別のコマンドで回避すること（例: `rm` の代わりに `find -delete` を使う）

**承認が必要な操作**（`.claude/settings.json` の ask で制御）
- `.claude/settings.json`、`docker-compose.yml`、`Dockerfile` などの変更は Edit/Write ツールで行い、承認時にユーザーが差分を確認する（Bash からの書き換えはサンドボックスで禁止）
- `gh pr create` の `--body-file` には scratchpad に作成したファイルのみを指定する

**Docker の起動**
- Claude が DB を起動する時は `docker compose -f docker-compose.yml up -d` を使う（`.env` や override ファイルによる compose ファイルの差し替えを防ぐため。`-f` なしはサンドボックス内で実行され失敗する）

**作業手順**
- 作業は main から切った作業ブランチで行う
- 作業完了前に `./gradlew checkstyleMain` と関連テストを実行し、結果を報告する（フロントエンドを変更した場合は `frontend/` で `npm run lint` と `npm run build`）
- 実装が完了したら（checkstyle・lint・build・テストの通過後、PR 作成前に）`/code-review high` を実行する
  - 指摘ごとに反映要否を検討し、妥当なものは反映して再度 checkstyle・lint・build・テストを実行する
  - 反映したら再度 `/code-review high` を実行し、対応が必要な指摘が出なくなるまで繰り返す。修正とレビューを 3 回繰り返しても対応が必要な指摘が残る場合は、それ以上修正せずユーザーに判断を仰ぐ
  - 反映しなかった指摘は理由とあわせてユーザーに報告する
  - 仕様の判断が必要なもの、影響範囲が広いもの、作業範囲外のものなど対応に迷う指摘は、反映前にユーザーに判断を仰ぐ
- ユーザーから PR のマージを伝えられたら（作業完了時）、`/claude-md-management:revise-claude-md` を実行し、作業で得た知見を CLAUDE.md に反映するか提案する（反映する場合は最新の main から新しい作業ブランチを切り、PR を作成する）
- Java 17 が必要（新しい JDK では起動不可）
- Python で外部パッケージが必要な場合は venv で隔離し、システムの Python にインストールしない
- Claude が作成する PR 本文・Issue 本文の末尾には `🤖 Generated with [Claude Code](https://claude.com/claude-code)` を入れる

## アーキテクチャ

**レイヤー構成**: Controller → Service (インターフェース + Impl) → Mapper (MyBatis) → MySQL

**パッケージ**: `com.example.equipment`

- `controller/` — REST エンドポイント。例外処理は各コントローラーの `@ExceptionHandler` で対応
- `service/` — ビジネスロジック。インターフェースと Impl クラスのペア構成
- `mapper/` — MyBatis マッパー（XML ではなく SQL アノテーションを使用）
- `entity/` — ドメインモデル（Equipment、Plan、History）
- `form/` — Bean Validation アノテーション付きのリクエスト DTO
- `exception/` — `ResourceNotFoundException`（404 にマッピング）

**設計上の注意点:**
- MyBatis の SQL はマッパーインターフェースにアノテーションで直接記述（XML ファイルなし）
- Lombok をゲッター・セッター・コンストラクター生成に全体的に使用
- `controller/` 内の `FindEquipmentResponse` は設備・計画・履歴を結合したクエリ結果の DTO
- CORS は `src/main/java/com/example/equipment/config/CorsConfig.java` でプロファイルごとに設定

## 環境プロファイル

`EQUIPMENT_ACTIVE_PROFILE` 環境変数で切り替え（デフォルト: `local`）。

- `application-local.properties` — MySQL は `localhost:3306`、CORS は `http://localhost:3000`
- `application-prod.properties` — AWS RDS MySQL、DB パスワードは `EQUIPMENT_DB_PASSWORD` 環境変数から取得、CORS は EC2 の IP

メール設定は `application.properties` で `EQUIPMENT_MAIL_USER` / `EQUIPMENT_MAIL_PASSWORD` 環境変数を使用。

## テスト

テスト実行前に Docker でテスト用 DB を起動する必要があります。

```bash
docker compose up -d
```

- **ユニットテスト** (Mockito): `*ServiceTest` — マッパー層をモック化
- **マッパーテスト** (DBRider): `*MapperTest` — 実 DB に接続し YAML フィクスチャを読み込み
- **統合テスト** (Spring Boot Test): `*IntegrationTest` — フルスタック

テストデータは DBRider フレームワークを使い、テストリソース内の YAML ファイルから読み込まれます。

## コマンド

### ローカルでのアプリ起動

以下の順番で起動する。

```bash
# 1. Docker 起動（MySQL）
docker compose up -d

# 2. Spring Boot 起動（ローカルプロファイル）
./gradlew bootRun

# 3. フロントエンド起動（別ターミナルで実行。Node 24 が必要: `nvm use`）
cd frontend && npm install && npm run dev
```

### その他のコマンド

```bash
# 全テスト実行
./gradlew test

# 特定のテストクラスを実行
./gradlew test --tests "com.example.equipment.service.EquipmentServiceTest"

# 特定のテストメソッドを実行
./gradlew test --tests "com.example.equipment.service.EquipmentServiceTest.メソッド名"

# コードスタイルチェック
./gradlew checkstyleMain

# ビルド
./gradlew build

# フロントエンド（frontend/ で実行）
npm run lint    # ESLint
npm run build   # 型チェック + 本番ビルド（dist/ に出力）
```

## コードスタイル

Checkstyle で Google Java Style Guide を適用（行の最大文字数: 100）。PR 提出前に `./gradlew checkstyleMain` を実行してください。CI でも自動実行され、違反は reviewdog で報告されます。

フロントエンドは ESLint（`frontend/eslint.config.js`）を適用。Vite の開発サーバーは Lint を実行しないため、フロントエンドを変更した PR の提出前に `npm run lint` と `npm run build` を実行してください。

## CI

GitHub Actions (`.github/workflows/ci.yml`) が main へのプッシュと PR で実行されます。
- `build` ジョブ: Checkstyle → Docker DB 起動 → テスト → レポート公開 → Discord 通知（Dependabot の PR では Checkstyle と Discord 通知をスキップ）
- `frontend` ジョブ: `npm ci` → `npm run lint` → `npm run build`
- `build` ジョブが依存取得時の 429（Too Many Requests）で失敗した場合はコード起因ではないため、失敗したジョブを再実行する

依存の更新は Dependabot（`.github/dependabot.yml`）で管理する。React 18・Chakra UI v2・react-router 7・TypeScript 6.0 などは意図的に据え置いており ignore に設定済み（上げる時は ignore を外す）。Spring Boot を含む Gradle の更新 PR は、CI が通っても bootRun と画面確認をしてからマージする
