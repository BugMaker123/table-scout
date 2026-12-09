# Privacy Policy / 隐私政策 — 网页智能提表 (Table Scout)

**Last Updated / 更新日期:** 2026-12-09

## 1. Overview / 概述
「网页智能提表」(Table Scout) is a browser side-panel extension that helps users extract structured tables and list data from web pages they are actively viewing and export them to Excel or CSV. We respect your privacy and do not operate any central tracking or data-collection servers.

「网页智能提表」是一款运行于浏览器侧边栏的网页数据采集与制表工具，仅在用户主动触发时提取当前浏览页面的公开或已授权可见内容，并导出为 Excel / CSV。本扩展**不设任何自有后台服务器**，不收集、不存储、不出售您的个人身份信息或浏览历史。

---

## 2. Data We Process & Where It Goes / 处理的数据与流向

1. **Web Page Content (DOM Data) / 网页内容数据**
   - **When accessed / 触发时机:** Only when you explicitly click actions such as「AI 诊断页面」「识别当前页」「点选样本」「开始采集」or「整页 AI 制表」. No background scraping or passive browsing history collection occurs.
   - **Where stored / 存储位置:** Extracted records are kept temporarily in your browser's local extension storage (`chrome.storage.local`) so you can preview, edit, clean, and export them.

2. **AI Model API Keys & Requests / AI 模型配置与请求**
   - **Local Storage / 本地保存:** Your API Base URL, Model Name, and API Key are stored strictly locally on your device via `chrome.storage.local`.
   - **Third-Party AI Providers / 第三方模型调用:** When you trigger AI features (field matching, page diagnosis, pagination assist, full-page table generation, or AI data cleaning), the selected page snippet or table rows are sent **directly from your browser** to the AI API endpoint you configured (e.g., OpenAI, DeepSeek, Gemini, Qwen, or your custom/local endpoint). No developer-operated proxy server is involved.

---

## 3. Data Retention & Deletion / 数据保留与删除
- All configuration and draft table records reside locally in `chrome.storage.local`.
- You can click the Reset button in the extension header at any time to clear current draft records and page state, or uninstall the extension to remove all locally stored data.

---

## 4. Contact / 联系方式
If you have any questions about this privacy policy, please contact the developer via the Support link on the Chrome Web Store listing or the project repository.
