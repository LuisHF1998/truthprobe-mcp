<p align="center">
  <img src="https://truthprobe.com/logo.svg" width="48" alt="TruthProbe" />
</p>

<h1 align="center">TruthProbe MCP Server</h1>

<p align="center">
  <strong>清楚知道你的 AI 花了多少钱 —— 以及你有没有被偷换模型。</strong>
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

## 它做什么

TruthProbe 是一个免费的 MCP Server，运行在你的 AI 编码工具内部：

- **消费追踪** — 实时成本监控，每日/每周趋势，异常告警
- **预算保护** — 消费突增超过日均 3 倍时立即提醒你
- **模型验证** — 检测中转站是否偷偷降级你的模型

无论你用官方 API（OpenAI、Anthropic、Google）还是中转站，都能用。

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

搞定。直接问你的 AI：*"今天花了多少钱？"*

### 配置文件位置

| 工具 | 配置路径 |
|------|---------|
| Claude Code | `.claude/settings.json` 或项目 `.mcp.json` |
| Claude Desktop | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Cursor（小龙虾） | 设置 > MCP Servers |
| Windsurf | 设置 > MCP |
| Codex CLI | `.codex/config.json` |

自动从 `OPENAI_BASE_URL` / `ANTHROPIC_BASE_URL` 检测你的服务商，无需额外配置。

## 使用场景

### 所有人都适用（官方 API 或中转站）

| 痛点 | TruthProbe 帮你 |
|------|-----------------|
| "Claude 到底花了我多少钱？" | 实时消费追踪，按天/周/模型细分 |
| "昨天账单突然翻倍了" | 自动告警：消费超日均 3 倍 |
| "哪个模型烧钱最多？" | 报告里有模型分布饼图 |
| "我的 API 现在正常吗？" | 可用性监控，每 5 分钟 ping |

### 中转站用户专属（API2D、OpenRouter、CloseAI 等）

| 痛点 | TruthProbe 帮你 |
|------|-----------------|
| "我买的是 Opus 还是 Sonnet？" | 多信号模型验证（85-97% 准确率） |
| "哪家中转站最靠谱？" | 社区数据驱动的信任/速度/价格排名 |
| "最近感觉中转站变慢了" | 时间分析 + 历史对比 |

## 功能

### 5 个内置工具

| 工具 | 功能 |
|------|------|
| `truthprobe_balance` | 消费追踪 — 今日、本周、余额、日均 |
| `truthprobe_report` | 完整报告 — 模型分布、成本趋势、异常 |
| `truthprobe_status` | 服务商健康 — 在线率、信任分、近期活动 |
| `truthprobe_verify` | 模型验证 — 探针 + 多信号分析 |
| `truthprobe_ranking` | 中转站对比 — 信任分、速度、价格排名 |

### 后台监控（自动运行）

静默运行，有事才提醒你：

- 每 **30 分钟** 检查余额变化
- 每 **5 分钟** ping 可用性
- 每 **30 分钟** 模型验证探针
- **主动告警** 推送到你的 AI 工具：
  - 消费突增（超日均 3 倍）
  - 服务商宕机
  - 信任分下降
  - 疑似模型偷换

### 自然语言交互

不用记命令，直接说人话：

| 你说 | TruthProbe 做 |
|------|--------------|
| "今天花了多少？" | 显示消费明细 |
| "出个周报" | 生成成本 + 信任趋势报告 |
| "我的中转站靠谱吗？" | 运行模型验证探针 |
| "帮我对比下中转站" | 显示信任/价格/速度排名 |
| "How much did I spend?" | 英文也行 |

## 示例输出

问 *"今天花了多少？"*：

```
┌─────────────────────────────────────────┐
│ 💰 消费概览                              │
├─────────────────────────────────────────┤
│ 今日:       $4.82                       │
│ 本周:       $23.40                      │
│ 日均:       $3.34                       │
│ 趋势:       ↑ 比上周高 44%              │
│                                         │
│ 主力模型:   claude-sonnet-4-6 (63%)     │
│ 服务商:     OpenAI（直连）               │
│ 状态:       正常                         │
└─────────────────────────────────────────┘
```

问 *"我的中转站靠谱吗？"*（中转站用户）：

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

## 检测原理

模型验证使用多信号分析：

| 信号 | 权重 | 检测内容 |
|------|------|---------|
| 文本分析 | 45% | 词汇丰富度、推理深度、输出模式 |
| 时间分析 | 40% | Token 生成速度、TTFB、模型特征签名 |
| 元数据 | 15% | API 响应头、模型字段验证 |

跨层级偷换（Opus→Sonnet、GPT-4o→mini）**85-97% 准确率**。

完整方法论：[truthprobe.com/methodology](https://truthprobe.com/methodology)

## 隐私与安全

- 所有数据**存在本地** `~/.truthprobe/`
- 你的 API Key **永远不会离开你的机器**
- 零遥测，零数据上传
- 完全开源 —— 自己审计代码

## 常见问题

**Q: 会拖慢我的请求吗？**
A: 不会。监控独立于正常工作流运行，零延迟影响。

**Q: 我直接用官方 API，有用吗？**
A: 有。消费追踪、异常告警、预算可视化对所有人都有价值。模型验证是中转站用户的额外功能。

**Q: 免费吗？**
A: 是的。全部 5 个工具 + 后台监控，永久免费。

**Q: 支持哪些服务商？**
A: 所有 OpenAI 兼容 API。官方（OpenAI、Anthropic、Google）和中转站（API2D、OpenRouter、CloseAI 等）均可。

## 中转站排行榜

看看各家中转站在信任、速度、价格上的表现：

[truthprobe.com/ranking](https://truthprobe.com/ranking)

## 链接

- [官网](https://truthprobe.com)
- [文档](https://truthprobe.com/docs)
- [中转站排行榜](https://truthprobe.com/ranking)
- [检测方法论](https://truthprobe.com/methodology)
- [报告问题](https://github.com/LuisHF1998/truthprobe-mcp/issues)
- [社区讨论](https://github.com/LuisHF1998/truthprobe-mcp/discussions)

## 参与贡献

发现 bug？有功能建议？请看 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## License

MIT — 随便用。
