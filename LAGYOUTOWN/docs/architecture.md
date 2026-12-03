<p align="center">
  <img src="https://raw.githubusercontent.com/LAGYOUNEKOKAKU/SAGYOU/main/LA.svg"
       alt="LAGYOU Logo"
       width="100">
</p>

# LAGYOUTOWN — Development Documentation
## ラ行タウンとは  
猫が小さな町を歩き回り、宝箱を見つけるゲーム。  
宝箱にぶつかるとびっくりして飛んでいくので、宝箱を開けることはできません。
## ラ行からのプロジェクト説明
Reactを中心としたWebアプリケーション開発、AIとの協働による開発手法を実践的に習得することを目的とした技術検証プロジェクト。

Webアプリケーションの企画・設計・実装・公開に至る一連の開発工程を経験し、関連する技術やツールを幅広く試用することを重視した。
なので、細部はおいておいて、外枠の実装を主眼としている。

また、AIを開発パートナーとして活用し、アイデアの具体化、技術調査、実装支援、問題解決などを通じて、人とAIが協働する開発スタイルの可能性を検証した。

今回使用したAIは  
- ChatGPT（Chat、Work、Codex）
- Cursor（1時間で冬眠）
- Copilot（作業効率化のPowerShell関連）
- Gemini（ジッピーが役に立たないこと言いだしたときのサポート）

使用したもの  
- Blender
- GitHub
- React
- VS Code  
  
  ## チームラ行
```mermaid
%%{init: {
  "flowchart": {
    "useMaxWidth": false,
    "nodeSpacing": 60,
    "rankSpacing": 70
  },

}}%%
flowchart TB
    A["<span style='font-size:20px'><b>ラ行猫格活用</b></span><br/><span style='font-size:18px'>人間</span>"]
    A --- B["<span style='font-size:20px'><b>ジッピー</b></span><br/><span style='font-size:16px'>GPT_CHAT</span><br/><span style='font-size:14px'>全般的補佐</span>"]
    A --- C["<span style='font-size:18px'><b>ワークマン</b></span><br/><span style='font-size:16px'>GPT_WORK</span><br/><span style='font-size:14px'>基本的Blender作業</span>"]
    A --- D["<span style='font-size:20px'><b>コーネリア様</b></span><br/><span style='font-size:16px'>GPT_Codex</span><br/><span style='font-size:14px'>高度なBlender作業</span>"]

    style A fill:#8055a5,color:#ffffff
    style B fill:#4F91A8,color:#263849
    style C fill:#FF69B4,color:#263849
    style D fill:#171717,color:#ffffff
```
  <span style="color: red;">※以下、ちょっとジッピーが作っただけで飾りです。</span>

> Blenderで制作した3Dの街を舞台に、猫を操作して探索するWebアプリケーション。

- Project: LAGYOUTOWN
- Repository: WEBAPLI
- Status: Initial development
- Last updated: 2026-12-03

---
- [LAGYOUTOWN 窶・Development Documentation](#lagyoutown-窶development-documentation)
- [1. Project Overview](#1-project-overview)
  - [1.1 Purpose](#11-purpose)
  - [1.2 Development Philosophy](#12-development-philosophy)
  - [1.3 Technology Stack](#13-technology-stack)
- [2. System Architecture](#2-system-architecture)
  - [2.1 System Overview](#21-system-overview)
  - [2.2 Responsibility Separation](#22-responsibility-separation)
    - [Blender](#blender)
    - [React](#react)
    - [Three.js](#threejs)
    - [Vercel](#vercel)
  - [2.3 Asset Loading](#23-asset-loading)
- [3. Application Structure](#3-application-structure)
  - [3.1 Repository Structure](#31-repository-structure)
  - [3.2 Module Design](#32-module-design)
- [4. Screen & Input Design](#4-screen-input-design)
  - [4.1 Main Screen](#41-main-screen)
  - [4.2 Responsive Design](#42-responsive-design)
  - [4.3 Input Architecture](#43-input-architecture)
- [5. Character & Animation Design](#5-character-animation-design)
  - [5.1 Character](#51-character)
  - [5.2 Animation States](#52-animation-states)
  - [5.3 Animation Management](#53-animation-management)
- [6. Camera Design](#6-camera-design)
- [7. World & Interaction Design](#7-world-interaction-design)
  - [7.1 World Exploration](#71-world-exploration)
  - [7.2 Terrain Detection](#72-terrain-detection)
- [8. Event Design](#8-event-design)
  - [8.1 Treasure Event](#81-treasure-event)
  - [8.2 Special Animation](#82-special-animation)
- [9. Architecture Decision Records](#9-architecture-decision-records)
  - [ADR-001: Technology Stack](#adr-001-technology-stack)
  - [ADR-002: 3D Asset Format](#adr-002-3d-asset-format)
  - [ADR-003: Input Architecture](#adr-003-input-architecture)
  - [ADR-004: Single Player First](#adr-004-single-player-first)
- [10. Development Progress](#10-development-progress)
  - [Implemented / Confirmed](#implemented-confirmed)
  - [Next Tasks](#next-tasks)
- [11. Development Rules for AI Agents](#11-development-rules-for-ai-agents)
  - [Documentation Maintenance](#documentation-maintenance)
- [12. Future Roadmap](#12-future-roadmap)


# 1. Project Overview

## 1.1 Purpose

Blenderで制作した3Dの街をWebブラウザ上に展開し、猫のキャラクターを操作して自由に探索できるアプリケーションを開発する。

PCおよびスマートフォンの両方に対応する。

## 1.2 Development Philosophy

- Blenderを3Dアセット制作環境として使用する。
- ReactとThree.jsを組み合わせてゲーム環境を構築する。
- PCとスマートフォンでゲームロジックを共通化する。
- 機能を段階的に追加できる構造にする。
- AI開発ツールが既存の設計意図を理解できる状態を維持する。

## 1.3 Technology Stack

| Area | Technology |
|---|---|
| 3D Modeling | Blender |
| 3D Format | GLB / glTF |
| Frontend | React |
| Language | TypeScript / JavaScript |
| 3D Engine | Three.js |
| Model Loader | GLTFLoader |
| Routing | React Router |
| Build Tool | Vite |
| Version Control | Git / GitHub |
| Hosting | Vercel |

---

# 2. System Architecture

## 2.1 System Overview

```mermaid
flowchart TD
    A[Blender] --> B[GLB Assets]
    B --> C[GitHub Repository]
    C --> D[Vercel Deployment]
    D --> E[Web Browser]

    E --> F[React]
    E --> G[Three.js]

    F --> H[UI / Routing]
    F --> I[Game State]

    G --> J[Scene]
    G --> K[Character]
    G --> L[Camera]
    G --> M[Animation]
    G --> N[World Interaction]
```

## 2.2 Responsibility Separation

### Blender

担当：
- 街のモデリング
- 猫のモデリング
- マテリアル・テクスチャ
- キャラクターアニメーション
- GLBエクスポート

### React

担当：
- アプリケーション画面
- UI管理
- 画面遷移
- 操作入力
- ゲーム状態管理

### Three.js

担当：
- 3Dシーン生成
- GLB読み込み
- キャラクター制御
- カメラ制御
- アニメーション再生
- 衝突判定・地形判定
- イベント演出

### Vercel

担当：
- Webアプリのホスティング
- GitHub連携によるデプロイ

## 2.3 Asset Loading

```mermaid
flowchart TD
    A[Application Start] --> B[Display Loading Screen]
    B --> C[Load Town GLB]
    C --> D[Load Cat GLB]
    D --> E[Initialize Three.js Scene]
    E --> F[Initialize Camera]
    F --> G[Initialize Animation]
    G --> H[Game Ready]
    H --> I[Display Town]
```

読み込み完了前にゲーム画面へ遷移しないこと。

---

# 3. Application Structure

## 3.1 Repository Structure

```text
WEBAPLI/
│
├── LAGYOUTOWN/
│   ├── public/
│   │   ├── models/
│   │   │   ├── TOWN.glb
│   │   │   └── Cat.glb
│   │   │
│   │   └── images/
│   │
│   ├── src/
│   │   ├── components/
│   │   ├── App.tsx
│   │   └── ...
│   │
│   ├── package.json
│   └── vite.config.ts
│
└── docs/
    ├── architecture.md
    ├── game-design.md
    ├── decisions/
    │   ├── 001-technology-stack.md
    │   └── 002-asset-management.md
    └── progress.md
```

※docsは推奨配置。実際の既存ファイル構成を確認してから追加する。

## 3.2 Module Design

機能ごとに責任を分離する。

| Module | Responsibility |
|---|---|
| App | アプリケーションの画面管理 |
| Town3D | 3Dゲーム画面 |
| Scene | Three.jsシーン管理 |
| Character | 猫のモデル・移動制御 |
| Camera | カメラ制御 |
| Animation | アニメーション管理 |
| Controls | PC・スマホ入力 |
| Event | ゲームイベント |

※名称は設計上の論理単位。既存コードの実際のファイル名・コンポーネント名とは照合すること。

---

# 4. Screen & Input Design

## 4.1 Main Screen

画面構成：

- 3D街の表示領域
- 猫のキャラクター
- カメラ
- スマートフォン用移動パッド
- ローディング画面

## 4.2 Responsive Design

| Feature | PC | Smartphone |
|---|---|---|
| 3D Display | Yes | Yes |
| Character Movement | Keyboard | Touch |
| Camera | Follow | Follow |
| UI | Desktop Layout | Mobile Layout |

## 4.3 Input Architecture

PCとスマートフォンの入力を共通の移動処理に渡す。

```mermaid
flowchart TD
    A[User Input] --> B{Input Type}
    B --> C[Keyboard]
    B --> D[Touch Pad]
    C --> E[Common Input State]
    D --> E
    E --> F[Movement Controller]
    F --> G[Character]
    G --> H[Animation]
```

入力方式ごとに別々の移動ロジックを持たないこと。

---

# 5. Character & Animation Design

## 5.1 Character

Blenderで制作した猫モデルをGLB形式で読み込む。

キャラクターの移動・向き・アニメーションはThree.js側で制御する。

## 5.2 Animation States

```mermaid
stateDiagram-v2
    [*] --> Idle

    Idle --> Walk: Move Input
    Walk --> Idle: Stop Input

    Idle --> Turn: Turn Action
    Walk --> Turn: Direction Change

    Turn --> Walk: Movement Continues
    Turn --> Idle: Movement Stops

    Idle --> Special: Event Trigger
    Walk --> Special: Event Trigger

    Special --> Idle: Event Complete
```

※実際のAnimationClip名・遷移条件はGLBと既存コードを確認して確定する。

## 5.3 Animation Management

Three.jsのAnimationMixerを使用する。

基本方針：

- 移動中は歩行アニメーション
- 停止中は待機アニメーション
- 向き変更時はターン動作
- 特殊イベント時は専用アニメーション

アニメーションの切り替え時には不自然な姿勢変化が発生しないようにする。

---

# 6. Camera Design

カメラは猫を追従する方式を基本とする。

将来的な調整項目：

- 追従距離
- カメラ高さ
- 視野角
- 追従の滑らかさ
- 回転制御
- 障害物による視界遮蔽への対応

---

# 7. World & Interaction Design

## 7.1 World Exploration

街の中を自由に探索できるようにする。

将来的な実装：

- 地面との高さ合わせ
- 坂道・斜面への対応
- 建物との衝突判定
- 障害物との衝突判定
- エリアごとのイベント

## 7.2 Terrain Detection

地形の高さ判定にはRaycasterを利用する方向で検討する。

```mermaid
flowchart TD
    A[Character Movement] --> B[Ground Detection]
    B --> C[Raycast]
    C --> D[Get Ground Height]
    D --> E[Adjust Character Position]
```

地形の傾斜や障害物については別途判定処理を設計する。

---

# 8. Event Design

## 8.1 Treasure Event

宝箱などの発見をきっかけに特殊アクションを実行する。

想定演出：

1. 特定地点でイベント発生
2. 猫が巨大化する
3. 巨大な猫が飛んでいくポーズを取る

## 8.2 Special Animation

巨大化は独立した巨大化アニメーションではなく、Three.js側でモデルのスケールを変更して表現する。

```mermaid
flowchart TD
    A[Event Trigger] --> B[Scale Up]
    B --> C[Play Giant Flying Animation]
    C --> D[Event Complete]
```

※「飛んでいく」はキャラクターの位置移動ではなく、現時点では飛行ポーズを表現する演出として扱う。

---

# 9. Architecture Decision Records

設計上の重要な判断を記録する。

## ADR-001: Technology Stack

**Decision:** React + Three.js + Vite

**Reason:**
- ReactによるUI管理
- Three.jsによる3D描画
- Viteによる開発・ビルド環境

## ADR-002: 3D Asset Format

**Decision:** GLB

**Reason:**
- モデルと関連データをまとめて扱える
- Three.jsで読み込める
- Blenderからエクスポートできる

## ADR-003: Input Architecture

**Decision:** PC・スマートフォンで共通の移動処理を使用する。

**Reason:**
入力方法とゲームロジックを分離し、機能追加や修正の影響範囲を小さくする。

## ADR-004: Single Player First

**Decision:** 初期段階ではシングルプレイとする。

**Reason:**
サーバー通信や同期処理を必要としない構成で、まずゲームとして成立させる。

---

# 10. Development Progress

## Implemented / Confirmed

- [x] Blenderによる街の制作
- [x] 猫モデルの制作
- [x] GLBエクスポート
- [x] React / Three.js環境構築
- [x] 3Dモデル読み込み
- [x] ローディング処理
- [x] GitHub管理
- [x] Vercelデプロイ
- [x] PCでの表示確認
- [x] スマートフォンでの表示確認
- [x] スマートフォン用移動パッド

## Next Tasks

- [ ] スマートフォン表示の調整
- [ ] ローディング画像の表示確認
- [ ] キャラクターの左右移動修正
- [ ] キャラクターの模様・外観調整
- [ ] アニメーション切り替え調整
- [ ] カメラ追従調整
- [ ] 地形判定
- [ ] 衝突判定
- [ ] 宝箱イベント

※チェック状況は2026-12-03時点の会話に基づく。実際のコードを検証した実装監査ではない。

---

# 11. Development Rules for AI Agents

CodexなどのAI開発ツールは、実装前に以下を確認すること。

1. READMEおよびdocs配下の設計書を読む。
2. 既存コードの構成を調べる。
3. 既存実装と設計書の差異を確認する。
4. 既存機能を不用意に削除しない。
5. 変更範囲を必要最小限にする。
6. ファイル名や配置を変更する場合は事前に確認する。
7. 実装後に動作確認を行う。
8. 設計に影響する変更があれば設計書を更新する。
9. 未実装の機能を実装済みとして記載しない。
10. 不明な仕様を推測で確定しない。

## Documentation Maintenance

設計書はソースコードと一緒にGitHubで管理する。

設計変更が発生した場合：

- architecture.md：システム構成の変更
- game-design.md：ゲーム仕様の変更
- decisions/：設計判断の変更
- progress.md：実装状況の変更

---

# 12. Future Roadmap

| Phase | Goal |
|---|---|
| Phase 1 | 街と猫の安定表示 |
| Phase 2 | 移動・操作・カメラ |
| Phase 3 | アニメーション |
| Phase 4 | 地形・衝突判定 |
| Phase 5 | イベント・ゲーム性 |
| Phase 6 | 街の拡張 |

---

**Document Policy**

This documentation is the development reference for LAGYOUTOWN.

Actual source code takes precedence when documenting the current implementation. Any differences between implementation and design must be identified and reconciled rather than silently assumed.