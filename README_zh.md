<p align="center">
  <img src="https://truthprobe.com/logo.svg" width="48" alt="TruthProbe" />
</p>

<h1 align="center">TruthProbe MCP Server</h1>

<p align="center">
  <strong>你的中转站有没有偷换模型？装上就知道。</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/truthprobe-mcp"><img src="https://img.shields.io/npm/v/truthprobe-mcp?color=00a3ff&label=npm" alt="npm" /></a>
  <a href="https://truthprobe.com"><img src="https://img.shields.io/badge/官网-truthprobe.com-27c93f" alt="website" /></a>
  <a href="#license"><img src="https://img.shields.io/badge/协议-MIT-9b7cff" alt="MIT" /></a>
</p>

<p align="center">
  支持 <b>Claude Code</b> · <b>Codex CLI</b> · <b>Cursor（小龙虾）</b> · <b>Windsurf</b> · <b>Hermes Agents</b> · 以及所有 <a href="https://modelcontextprotocol.io/">MCP 兼容工具</a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <b>中文</b>
</p>

---

## 痛点

你充了钱买 `claude-opus-4-7`，但你真的拿到 Opus 了吗？

很多中转站（API2D、CloseAI、某些小站）会偷偷降级模型 —— 收你 Opus 的钱，给你 Sonnet 甚至 Haiku 的输出。从回复本身根本看不出来。

## 解决方案

TruthProbe 作为 MCP Server 运行在你的 AI 编码工具内部，持续监控每次交互：

- **模型真不真？** — 多信号验证，检测是否被偷换
- **花了多少钱？** — 实时消费追踪，异常告警
- **中转站稳不稳？** — 可用性监控，宕机提醒

零代码改动。零配置。装上就用。

## 快速开始

```bash
npm install -g truthprobe-mcp
```

在你的 AI 工具的 MCP 配置中添加：

```json
{
  "mcpServers": {
    "truthprobe": {
      "command": "truthprobe-mcp"
    }
  }
}
```

搞定。直接问你的 AI：*"我的中转站靠谱吗？"*

### 配置文件位置

| 工具 | 配置路径 |
|------|---------|
| Claude Code | `.claude/settings.json` 或项目 `.mcp.json` |
| Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Cursor（小龙虾） | 设置 > MCP Servers |
| Windsurf | 设置 > MCP |
| Codex CLI | `.codex/config.json` |

TruthProbe 自动从 `OPENAI_BASE_URL` / `ANTHROPIC_BASE_URL` 环境变量检测你的中转站，无需额外配置。

## 功能

### 5 个内置工具

| 工具 | 功能 |
|------|------|
| `truthprobe_verify` | 发送探针请求，分析回复是否匹配声称的模型 |
| `truthprobe_status` | 显示中转站信任分、在线率、近期活动 |
| `truthprobe_balance` | 消费追踪：今日 / 本周 / 余额变化 |
| `truthprobe_report` | 完整审计报告，含模型分布图 |
| `truthprobe_ranking` | 中转站横评：信任分、速度、价格对比 |

### 后台监控（自动运行）

TruthProbe 在后台持续工作：

- 每 **30 分钟** 对中转站发送验证探针
- 每 **5 分钟** ping 可用性
- 每 **30 分钟** 检查余额变化
- 发现问题 **主动提醒你**

你会自动收到以下告警：
- 疑似模型偷换
- 信任分下降
- 消费突增（超过日均 3 倍）
- 中转站宕机

### 自然语言交互

不用记命令，直接说人话：

| 你说 | TruthProbe 做 |
|------|--------------|
| "我的中转站靠谱吗？" | 运行验证探针 |
| "今天花了多少？" | 显示消费明细 |
| "出个审计报告" | 生成完整报告 |
| "帮我对比下中转站" | 显示信任/价格/速度排名 |
| "Is my provider honest?" | 英文也行 |

## 检测原理

对每次探针回复进行多信号分析：

| 信号 | 权重 | 检测内容 |
|------|------|---------|
| 文本分析 | 45% | 词汇丰富度、推理深度、输出模式 |
| 时间分析 | 40% | Token 生成速度、TTFB、与声称模型的一致性 |
| 元数据 | 15% | API 响应头、模型字段验证 |

综合置信度：跨层级偷换（如 Opus→Sonnet）**85-97% 准确率**。

完整方法论：[truthprobe.com/methodology](https://truthprobe.com/methodology)

## 隐私与安全

- 所有数据**存在本地** `~/.truthprobe/`
- 你的 API Key **永远不会离开你的机器**
- 零遥测，零数据上传
- 完全开源 —— 自己审计代码

## 示例输出

问 "我的中转站靠谱吗？" 时：

```
┌─────────────────────────────────────────┐
│ 🔍 验证结果                              │
├─────────────────────────────────────────┤
│ 请求模型:  claude-sonnet-4-6            │
│ 检测结果:  claude-sonnet-4-6 ✓          │
│ 信任分:    ████████░░ 82/100            │
│ 状态:      通过                          │
│ 中转站:    API2D (api2d.com)            │
└─────────────────────────────────────────┘
```

## 中转站排行榜

看看各家中转站在信任、速度、价格上的表现：

[truthprobe.com/ranking](https://truthprobe.com/ranking)

欢迎匿名贡献你的检测数据，帮助社区完善排名。

## 常见问题

**Q: 会拖慢我的请求吗？**
A: 不会。探针独立于正常工作流运行，零延迟影响。

**Q: 用官方 API（直连 OpenAI/Anthropic）也能用吗？**
A: 可以 —— 用来追踪消费和异常告警，即使不用中转站也有价值。

**Q: 我的中转站是诚实的怎么办？**
A: 那很好！你会有一个信任分来证明它。安心也是价值。

**Q: 免费吗？**
A: 是的。全部 5 个工具 + 后台监控，永久免费。

## 链接

- [官网](https://truthprobe.com)
- [文档](https://truthprobe.com/docs)
- [中转站排行榜](https://truthprobe.com/ranking)
- [检测方法论](https://truthprobe.com/methodology)
- [报告问题](https://github.com/LuisHF1998/truthprobe-mcp/issues)
- [社区讨论](https://github.com/LuisHF1998/truthprobe-mcp/discussions)

## 参与贡献

发现 bug？有功能建议？欢迎提 [Issue](https://github.com/LuisHF1998/truthprobe-mcp/issues) 或加入 [Discussion](https://github.com/LuisHF1998/truthprobe-mcp/discussions)。

## License

MIT — 随便用。
