# 英语单词记忆

只覆盖期末考试词汇范围中三个课程单元的 151 个 AWL 与 Off-list 核心词。

## 功能

- 151 词完整覆盖与词格进度
- 主界面可自由设置每日计划词数（20 / 50 / 100 / 全部或直接输入）
- 多组中文释义、词性与基本变形
- 依据教材原文整理的例句及中文翻译
- “认识 / 还不熟”记忆状态和多轮间隔复习
- 全词库搜索、单元筛选、阅读类型筛选、状态筛选
- 学习记录本地保存，可离线使用
- 不含听力、发音或音频

## 启动

双击 `启动英语单词记忆.command`。也可以在当前文件夹运行：

```sh
/Library/Frameworks/Python.framework/Versions/3.14/bin/python3 -m http.server 8765 --bind 127.0.0.1
```

然后打开 <http://127.0.0.1:8765/>。

手机与 Mac 连接同一个 Wi‑Fi 后，使用启动窗口显示的局域网地址，例如
`http://192.168.1.20:8765/`。不能使用 `127.0.0.1`，因为它在手机上指向手机自身。

学习状态保存在浏览器 `localStorage` 中，不上传。清除网站数据会同时清除学习记录。

## 复习策略

复习主体采用 SuperMemo SM-2 的间隔规则，并加入现代复习系统常用的 10 分钟同轮补记：

- 选择“还不熟”后，该词会在本轮稍后再次出现；10 分钟后也会成为到期复习。
- 第一次选择“认识了”：1 天后复习。
- 第二次选择“认识了”：6 天后复习。
- 之后：上一次间隔乘以 1.3–2.5 的熟练系数。
- 到期复习优先，不会被较小的每日计划截断；剩余计划再由新词补足。

参考资料：

- [SuperMemo 2 Algorithm](https://www.super-memory.com/english/ol/sm2.htm)
- [Anki Manual: FSRS and desired retention](https://docs.ankiweb.net/deck-options.html#fsrs)
- [FSRS Algorithm](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm)
