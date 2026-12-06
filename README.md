<div align="center">

# 🏮 云禅古寺 · 3D 沉浸式禅境许愿寺庙
### Cloud Zen Temple — Interactive 3D Zen Wishing Sanctuary, Web Audio Rituals & Dual-Mode Oracle

[**🇨🇳 简体中文**](./README.md) · [**🇺🇸 English**](./README.en.md)

[![Live 3D Sanctuary](https://img.shields.io/badge/🏮_步入云禅古寺-Live_3D_Sanctuary-d4a548?style=for-the-badge)](https://aicuc.github.io/simiao/)
[![GitHub Stars](https://img.shields.io/github/stars/aicuc/simiao?style=for-the-badge&logo=github&color=fde6a6)](https://github.com/aicuc/simiao/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/aicuc/simiao?style=for-the-badge&logo=github&color=5ec2e6)](https://github.com/aicuc/simiao/network/members)
[![CI & Pages](https://img.shields.io/github/actions/workflow/status/aicuc/simiao/deploy-pages.yml?branch=main&style=for-the-badge&label=Build_%26_Pages)](https://github.com/aicuc/simiao/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](./LICENSE)

**基于 React 19 + TypeScript + Three.js (WebGL) + Web Audio API 打造的 3D 东方古建禅院与数字许愿圣地**  
*Walk through a procedural 3D courtyard & 5 enterable halls, kneel on prayer cushions, offer 3 sticks of incense, strike the wooden fish & tuned singing bowls, draw bamboo fortune slips, and unbox descending Celestial Future Packs.*

[**👉 立即在线步入 3D 古寺 (Live Demo)**](https://aicuc.github.io/simiao/) · [**🤝 参与开源共建 (Good First Issues)**](https://github.com/aicuc/simiao/issues)

</div>

---

## 📸 3D 禅境实机预览 · Live WebGL Preview

![云禅古寺 3D 禅境中庭与五大殿堂实机预览](./public/preview.png)

---

## ✨ 核心沉浸体验 · Highlights

- 🏯 **山门中庭与五大可推门步入殿堂（5 Enterable 3D Halls）**：支持第三人称行者与第一人称视角切换（`V` 键），使用 `WASD` / 方向键或点击顶部殿名自由漫步台阶，靠近时雕花木门缓缓推开：
  1. **大雄宝殿 · 释迦牟尼佛**（`136.1 Hz` 镇寺总愿 · 平安顺遂 · 心境清明）
  2. **聚宝财神殿 · 武财神赵公明**（`164.81 Hz` 正偏财运 · 事业兴旺 · 招财纳福）
  3. **药师琉璃殿 · 药师琉璃光如来**（`174.61 Hz` 健康长寿 · 消灾延寿 · 身心安康）
  4. **文殊智慧殿 · 大智文殊菩萨**（`196.0 Hz` 学业考运 · 智慧开悟 · 思维清明）
  5. **大悲观音阁 · 观世音菩萨**（`216.0 Hz` 心愿达成 · 姻缘和合 · 慈悲解忧）
- 🌅 **真实日出日落实时天象系统（4-Phase Dynamic Sky & Lanterns）**：默认同步本地时钟自动切换 **晨曦破晓 (`dawn`) · 白昼晴空 (`day`) · 暮鼓晚照 (`dusk`) · 星月禅夜 (`night`)**，亦可一键手动切换四时灯火氛围。
- 🙏 **蒲团跪拜、三叩首与全套声学法器（3D Rituals & Web Audio Synthesis）**：
  - 点击殿前草编蒲团平滑落座仰视烛光法相，点击**「虔诚三拜叩首」**完成三拜俯仰礼与钟磬共鸣；
  - 敬奉**三炷清香**（实时风场袅袅青烟粒子）、敲击**电子木鱼**积攒功德、叩响各殿专属基频**铜颂钵**、摇动**竹签筒**求取上上灵签。
- 🎁 **虔诚许愿与「天降锦囊 · 未来显化礼盒」（Celestial Future Packs）**：许下心愿后触发祈福法会动画，3D 锦囊礼盒自莲台光柱缓缓降临——拆开即可获得匹配的古今先贤/宗师未来路线图、阶段里程碑与开运执行清单。
- 🧠 **双模式灵境对话引擎（Offline Zen Engine + BYOK LLM）**：**无需任何 API Key 即可 100% 离线开箱体验**全套解签与许愿锦囊；同时支持在「AI 设置」中配置 `DeepSeek`、`OpenAI`、`Google Gemini` 或任意 OpenAI 兼容接口（密钥仅保存在本地浏览器 `localStorage`）。

---

## 🚀 本地运行与二次开发 · Quick Start

```bash
git clone https://github.com/aicuc/simiao.git
cd simiao

npm install
npm run dev      # 启动本地开发服务器 (http://localhost:5173)
npm run build    # 执行 TypeScript 严格校验与生产环境打包 (dist/)
```

### 🍴 为什么值得 Fork？(Customize in 5 Minutes)
- 在 `src/data/halls.ts` 与 `src/data/fortunes.ts` 中几行配置即可扩展新的祈福殿堂、楹联或签诗；
- Fork 后在仓库 **Settings → Pages → Source** 选择 **`GitHub Actions`**，推送代码即自动构建上线属于你自己的 3D 许愿祈福站！

---

## 🌌 开源三维与可视化交互矩阵 · Open Interactive Studio by [@aicuc](https://github.com/aicuc)

| 项目 | 领域与核心亮点 | 在线体验 | GitHub 仓库 |
| :--- | :--- | :---: | :---: |
| **🏮 云禅古寺 Simiao** | 3D 沉浸式禅境许愿古寺、木鱼颂钵与天降锦囊 | [Live Demo](https://aicuc.github.io/simiao/) | [aicuc/simiao](https://github.com/aicuc/simiao) |
| **🏺 观穴 GuanXue** | 3D 东方人体十四经脉与骨度分寸取穴图谱 | [Live Demo](https://aicuc.github.io/3d-acupoint-atlas/) | [aicuc/3d-acupoint-atlas](https://github.com/aicuc/3d-acupoint-atlas) |
| **⚡ 观痛 GuanTong** | 3D 肌筋膜激痛点与「哪里痛反查真凶」图谱 | [Live Demo](https://aicuc.github.io/trigger-point-atlas/) | [aicuc/trigger-point-atlas](https://github.com/aicuc/trigger-point-atlas) |
| **🍵 观草 GuanCao** | 东方节气食养与体质寒热养生茶配伍罗盘 | [Live Demo](https://aicuc.github.io/herbal-tea-compass/) | [aicuc/herbal-tea-compass](https://github.com/aicuc/herbal-tea-compass) |
| **🏯 观构 GuanGou** | 3D 东方古建斗拱榫卯与屋顶规制爆炸拆解图谱 | [Live Demo](https://aicuc.github.io/dougong-3d-atlas/) | [aicuc/dougong-3d-atlas](https://github.com/aicuc/dougong-3d-atlas) |
| **🚨 破门 PoMen** | 3D 新能源车断电机械开门与破窗逃生图谱 | [Live Demo](https://aicuc.github.io/ev-escape-atlas/) | [aicuc/ev-escape-atlas](https://github.com/aicuc/ev-escape-atlas) |
| **🏠 透壁 TouBi** | 3D 房屋隐蔽工程与反味/漏水/串串房排查沙盘 | [Live Demo](https://aicuc.github.io/home-xray-lab/) | [aicuc/home-xray-lab](https://github.com/aicuc/home-xray-lab) |
| **💊 辨药 BianYao** | 家庭药箱混吃冲突与中成药隐形西药雷达 | [Live Demo](https://aicuc.github.io/otc-conflict-radar/) | [aicuc/otc-conflict-radar](https://github.com/aicuc/otc-conflict-radar) |

---

## ⚠️ 文化体验说明 · Note

本项目为融合传统东方建筑美学、WebGL 数字艺术与正念冥想（Mindfulness）的互动文化体验作品，所有签诗解读与锦囊指引仅供心灵舒缓与正向激励参考。
