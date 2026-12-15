---
layout: page
title: 智路OS 4.0
titleTemplate: “双智”城市数字化通用底座
---

<section class="zl-hero">
  <div class="zl-wrap">
    <h1>智路OS 4.0</h1>
    <p class="zl-tagline">“双智”城市数字化通用底座</p>
    <p class="zl-desc">以统一的通道与标准消息为交换语言，把设备接入、算法服务与应用构建纳入同一套运行时与交付规范；跨厂商能力在同一台设备上共存、组合与替换。</p>
    <div class="zl-btns">
      <a class="zl-btn-primary" href="/guide/spec">阅读技术规范</a>
      <a class="zl-btn-ghost" href="https://gitee.com/ZhiluCommunity" target="_blank" rel="noreferrer">查看开源代码</a>
    </div>
    <div class="zl-chips">
      <span class="zl-chip">Apache-2.0</span>
      <span class="zl-chip">Ubuntu 22.04</span>
      <span class="zl-chip">C++ · Python</span>
      <span class="zl-chip">x86_64 · arm64</span>
    </div>
  </div>
  <a class="zl-scroll" href="#cap" aria-label="向下浏览">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6" /></svg>
  </a>
</section>

<div class="zl-wrap">

  <section class="zl-section" id="cap">
    <div class="zl-sec-no">01 / CAPABILITY</div>
    <h2>核心能力</h2>
    <div class="zl-grid">
      <div class="zl-card">
        <h3>标准贯通</h3>
        <p>通道与标准消息统一，设备、算法、服务与应用即插即用。</p>
      </div>
      <div class="zl-card">
        <h3>形态完备</h3>
        <p>组件、可执行程序与 Python 三种形态共用一套规范。</p>
      </div>
      <div class="zl-card">
        <h3>交付可复现</h3>
        <p>依赖、版本与能力由清单声明，库与运行件分别交付。</p>
      </div>
      <div class="zl-card">
        <h3>编排驱动</h3>
        <p>Pipeline 由声明式描述编译生成，可视化与 Agent 同标准。</p>
      </div>
      <div class="zl-card">
        <h3>运维闭环</h3>
        <p>可部署、可启停、可开关、可升级回滚，状态可观测。</p>
      </div>
      <div class="zl-card">
        <h3>开放演进</h3>
        <p>插件扩展包内能力，桥接存量系统，SDK 按需引入。</p>
      </div>
    </div>
  </section>

</div>

<section class="zl-band" id="arch">
  <div class="zl-wrap">
    <div class="zl-sec-no">02 / ARCHITECTURE</div>
    <h2>总体架构</h2>
    <div class="zl-arch">
      <img src="/arch.svg" alt="智路OS 4.0 总体架构" />
    </div>
  </div>
</section>

<div class="zl-wrap">

  <section class="zl-section" id="docs">
    <div class="zl-sec-no">03 / DOCUMENTATION</div>
    <h2>文档</h2>
    <div class="zl-two">
      <a class="zl-card" href="/guide/spec">
        <h3>技术规范</h3>
        <p>总体架构、包规范、接口规范、编排引擎、端侧管理与适配指南。</p>
      </a>
      <a class="zl-card" href="/guide/package">
        <h3>包管理工具</h3>
        <p>清单语法、依赖声明、构建、打包与部署的完整用法。</p>
      </a>
      <a class="zl-card" href="/guide/migration">
        <h3>项目迁移</h3>
        <p>存量工程替换 CyberRT 的步骤、约束与验收方法。</p>
      </a>
      <a class="zl-card" href="/guide/manager">
        <h3>端侧管理模块</h3>
        <p>包生命周期、能力开关与状态上报的职责边界。</p>
      </a>
    </div>
  </section>

  <section class="zl-section" id="open">
    <div class="zl-sec-no">04 / OPEN SOURCE</div>
    <h2>开源与版本</h2>
    <div class="zl-two">
      <div class="zl-card">
        <h3>开源代码</h3>
        <p>核心主库 airos-edge，框架、组件示例与 proto 定义按 4.0 包规范重组。</p>
        <p style="margin-top: 14px"><a href="https://gitee.com/ZhiluCommunity" target="_blank" rel="noreferrer" style="color: var(--zl-violet); font-weight: 700">gitee.com/ZhiluCommunity →</a></p>
      </div>
      <div class="zl-card">
        <h3>版本矩阵</h3>
        <table class="zl-table">
          <tr><td>操作系统</td><td>Ubuntu 22.04</td></tr>
          <tr><td>通信中间件</td><td>CyberRT 10.0</td></tr>
          <tr><td>JetPack（Orin）</td><td>6.2</td></tr>
          <tr><td>包管理工具</td><td>airospkg 1.0.0</td></tr>
          <tr><td>protobuf</td><td>3.14</td></tr>
          <tr><td>FastDDS</td><td>2.14</td></tr>
          <tr><td>Python</td><td>3.10</td></tr>
        </table>
      </div>
    </div>
  </section>

</div>

<div class="zl-foot">© 2026 ZhiluCommunity · zhiluos@163.com</div>
