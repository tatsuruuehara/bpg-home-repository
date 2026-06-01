# Slack App 作成手順

## 1. Slack App 作成

1. https://api.slack.com/apps にアクセス
2. 「Create New App」→「From scratch」
3. App Name: `CARDS AI Consultant`
4. Workspace: `CARDS Inc` を選択

## 2. Socket Mode 有効化

1. 左メニュー「Socket Mode」→ Enable
2. App-Level Token を生成（Name: `socket-token`, Scope: `connections:write`）
3. 生成された `xapp-...` トークンを `.env` の `SLACK_APP_TOKEN` に設定

## 3. Bot Token Scopes 設定

左メニュー「OAuth & Permissions」→ Bot Token Scopes に追加:

- `app_mentions:read` — メンション検知
- `chat:write` — メッセージ送信
- `users:read` — ユーザー名取得
- `channels:history` — チャンネル履歴読み取り
- `groups:history` — プライベートチャンネル履歴

## 4. Event Subscriptions

1. 左メニュー「Event Subscriptions」→ Enable
2. 「Subscribe to bot events」に追加:
   - `app_mention`
   - `message.channels`（オプション）

## 5. Install to Workspace

1. 左メニュー「Install App」→「Install to Workspace」
2. 権限を許可
3. `xoxb-...` トークンを `.env` の `SLACK_BOT_TOKEN` に設定
4. 「Basic Information」の Signing Secret を `.env` の `SLACK_SIGNING_SECRET` に設定

## 6. チャンネルにBotを追加

`#bp_ai` チャンネル（または任意のチャンネル）で:
```
/invite @CARDS AI Consultant
```

## 7. Google Drive 共有設定

サービスアカウントのメールアドレス（`xxx@project.iam.gserviceaccount.com`）に
以下のDriveフォルダを「閲覧者」で共有:

- Slackログ: https://drive.google.com/drive/u/0/folders/14U76cuOkv3dTsM7P8Vrpu7wCz8fandNF
- 議事録: https://drive.google.com/drive/u/0/folders/1DbF9KdBUf6T_wvwdnQpRP9UV-DPdN7NH

## 8. 起動

```bash
cd ~/Documents/Claude/agent-system/agents/slack-consultant
./setup.sh
python app.py
```
