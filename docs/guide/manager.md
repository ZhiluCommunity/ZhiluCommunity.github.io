# AirosManager 与平台详细设计

## 1. 技术架构

本方案实现平台对 MEC 容器部署、业务包运行及设备状态的统一管理。平台负责版本发布、任务下发和状态展示；宿主机上的云边 CLI 负责认证通信与文件下载，AirosManager 负责执行业务更新、启停、故障恢复及日志管理。每台 MEC 支持多个厂商容器，通过标签识别唯一核心容器，在其中完成业务包管理和外设数据采集。业务更新提供两种方式：bundle OTA 独立更新核心容器内的业务包，镜像 OTA 通过厂商启动、停止脚本整体切换多个容器及其运行环境。Manager 自身以宿主机 deb 独立升级，由 CLI 调用固定更新程序执行。

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 700" role="img" aria-labelledby="airos-manager-arch-title airos-manager-arch-desc" style="display:block;width:100%;height:auto;max-width:800px;margin:16px auto;">
  <title id="airos-manager-arch-title">AirosManager 与平台技术架构</title>
  <desc id="airos-manager-arch-desc">平台保存 bundle、多镜像列表及厂商 start.sh/end.sh。CLI 负责认证通信、脚本及业务包下载和任务映射；Manager 拉取镜像、执行部署脚本并检查配套容器。核心容器使用两个命名卷保存包和状态，所有容器的日志目录直接映射至宿主机数据盘上的 /xlog/log。Manager 安装包自带监控 deb，并负责业务管理、监控和日志滚存；日志所在磁盘使用率超过 80% 时清理历史日志。</desc>
  <defs>
    <marker id="airos-manager-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 Z" fill="#64748b"/>
    </marker>
  </defs>
  <rect width="880" height="700" rx="12" fill="#ffffff"/>
  <g font-family="-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif" fill="#1e293b">
    <rect x="32" y="12" width="816" height="78" rx="8" fill="#eef2ff" stroke="#818cf8" stroke-width="1.5"/>
    <text x="440" y="38" text-anchor="middle" font-size="21" font-weight="600">云端平台</text>
    <g fill="#ffffff" stroke="#c7d2fe">
      <rect x="56" y="50" width="180" height="28" rx="5"/>
      <rect x="248" y="50" width="180" height="28" rx="5"/>
      <rect x="440" y="50" width="180" height="28" rx="5"/>
      <rect x="632" y="50" width="192" height="28" rx="5"/>
    </g>
    <g text-anchor="middle" font-size="17">
      <text x="146" y="70">包与镜像发布</text>
      <text x="338" y="70">MEC 与外设视图</text>
      <text x="530" y="70">能力展示与控制</text>
      <text x="728" y="70">任务与操作记录</text>
    </g>
    <rect x="16" y="142" width="848" height="546" rx="10" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
    <text x="40" y="165" font-size="20" font-weight="600">MEC 物理机</text>
    <path d="M 440 94 V 172" fill="none" stroke="#64748b" stroke-width="1.5" marker-start="url(#airos-manager-arrow)" marker-end="url(#airos-manager-arrow)"/>
    <text x="458" y="112" font-size="16" fill="#475569">↓ 操作指令、下载 URL</text>
    <text x="458" y="134" font-size="16" fill="#475569">↑ 执行结果、运行状态</text>
    <rect x="56" y="176" width="768" height="72" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="126" y="218" text-anchor="middle" font-size="20" font-weight="600">云边 CLI</text>
    <line x1="184" y1="188" x2="184" y2="236" stroke="#e2e8f0"/>
    <g fill="#f8fafc" stroke="#e2e8f0">
      <rect x="200" y="187" width="192" height="26" rx="5"/>
      <rect x="404" y="187" width="192" height="26" rx="5"/>
      <rect x="608" y="187" width="200" height="26" rx="5"/>
      <rect x="200" y="217" width="192" height="26" rx="5"/>
      <rect x="404" y="217" width="192" height="26" rx="5"/>
      <rect x="608" y="217" width="200" height="26" rx="5"/>
    </g>
    <g text-anchor="middle" font-size="17">
      <text x="296" y="206">设备身份</text>
      <text x="500" y="206">认证鉴权</text>
      <text x="708" y="206">平台通信</text>
      <text x="296" y="236">脚本与包下载</text>
      <text x="500" y="236">任务映射</text>
      <text x="708" y="236">整机资源采集</text>
    </g>
    <path d="M 440 252 V 282" fill="none" stroke="#64748b" stroke-width="1.5" marker-start="url(#airos-manager-arrow)" marker-end="url(#airos-manager-arrow)"/>
    <text x="420" y="274" text-anchor="end" font-size="14" fill="#475569">指令与文件路径 ↓ / 结果与状态 ↑</text>
    <text x="458" y="274" font-size="16" fill="#475569">Unix Socket HTTP</text>
    <rect x="56" y="286" width="768" height="110" rx="8" fill="#eef2ff" stroke="#818cf8" stroke-width="1.5"/>
    <text x="440" y="311" text-anchor="middle" font-size="20" font-weight="600">AirosManager（宿主机 systemd 服务）</text>
    <g fill="#ffffff" stroke="#c7d2fe">
      <rect x="72" y="324" width="140" height="28" rx="5"/>
      <rect x="220" y="324" width="140" height="28" rx="5"/>
      <rect x="368" y="324" width="140" height="28" rx="5"/>
      <rect x="516" y="324" width="140" height="28" rx="5"/>
      <rect x="664" y="324" width="144" height="28" rx="5"/>
      <rect x="72" y="360" width="178" height="26" rx="5"/>
      <rect x="258" y="360" width="178" height="26" rx="5"/>
      <rect x="444" y="360" width="178" height="26" rx="5"/>
      <rect x="630" y="360" width="178" height="26" rx="5"/>
    </g>
    <g text-anchor="middle" font-size="17">
      <text x="142" y="344" font-size="16">镜像与容器</text>
      <text x="290" y="344" font-size="16">运行包 OTA</text>
      <text x="438" y="344" font-size="16">启停与回滚</text>
      <text x="586" y="344" font-size="16">事件开关</text>
      <text x="736" y="344" font-size="16">日志滚存清理</text>
      <text x="161" y="379" font-size="16">包与容器监控</text>
      <text x="347" y="379">外设在线监控</text>
      <text x="533" y="379">任务执行与恢复</text>
      <text x="719" y="379">状态汇总上报</text>
    </g>
    <path d="M 440 400 V 430" fill="none" stroke="#64748b" stroke-width="1.5" marker-start="url(#airos-manager-arrow)" marker-end="url(#airos-manager-arrow)"/>
    <text x="420" y="422" text-anchor="end" font-size="14" fill="#475569">宿主机执行 start.sh / end.sh</text>
    <text x="458" y="422" font-size="15" fill="#475569">Docker：Pull / Inspect / Exec / Stats</text>
    <rect x="56" y="434" width="768" height="124" rx="8" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/>
    <text x="72" y="454" font-size="17" font-weight="600">厂商多容器部署</text>
    <rect x="64" y="462" width="752" height="88" rx="6" fill="#ffffff" stroke="#cbd5e1"/>
    <text x="72" y="477" font-size="13" fill="#475569">核心容器（airos.managed=true）</text>
    <g fill="#f8fafc" stroke="#e2e8f0">
      <rect x="72" y="483" width="148" height="52" rx="5"/>
      <rect x="248" y="483" width="220" height="52" rx="5"/>
      <rect x="496" y="483" width="312" height="52" rx="5"/>
    </g>
    <g text-anchor="middle" font-size="17">
      <text x="146" y="515">airospkg</text>
      <text x="358" y="503">业务运行包</text>
      <text x="358" y="525" font-size="15" fill="#475569">run.sh 及子进程</text>
      <text x="652" y="500" font-size="15">airos-device-monitor（deb 安装）</text>
    </g>
    <g fill="#ffffff" stroke="#e2e8f0">
      <rect x="504" y="507" width="132" height="22" rx="4"/>
      <rect x="654" y="507" width="146" height="22" rx="4"/>
    </g>
    <g text-anchor="middle" font-size="14" fill="#475569">
      <text x="570" y="523">CyberRT 订阅</text>
      <text x="727" y="523">外设状态快照</text>
    </g>
    <path d="M 224 509 H 244" fill="none" stroke="#64748b" stroke-width="1.3" marker-end="url(#airos-manager-arrow)"/>
    <path d="M 638 518 H 650" fill="none" stroke="#64748b" stroke-width="1.2" marker-end="url(#airos-manager-arrow)"/>
    <path d="M 440 558 V 592" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
    <text x="458" y="583" font-size="15" fill="#475569">包与状态使用卷；日志映射宿主机数据盘</text>
    <rect x="56" y="596" width="768" height="76" rx="8" fill="#f0fdfa" stroke="#5eead4" stroke-width="1.5"/>
    <text x="440" y="618" text-anchor="middle" font-size="19" font-weight="600">宿主机持久化：命名卷 + 数据盘日志目录</text>
    <g fill="#ffffff" stroke="#99f6e4">
      <rect x="72" y="627" width="236" height="34" rx="5"/>
      <rect x="320" y="627" width="236" height="34" rx="5"/>
      <rect x="568" y="627" width="240" height="34" rx="5"/>
    </g>
    <g text-anchor="middle" font-size="17">
      <text x="190" y="650" font-size="16">package 卷：包与版本</text>
      <text x="438" y="650" font-size="16">state 卷：配置与快照</text>
      <text x="688" y="650" font-size="15">/xlog/log：超 80% 清理</text>
    </g>
  </g>
</svg>

图中实线表示调用关系，虚线表示持久化挂载。部署脚本在宿主机执行，包管理及外设采集在核心容器内执行。

### 1.1 技术选型与运行方式

| 项目 | 方案 |
|---|---|
| 开发语言 | Python 3.10，运行于 Ubuntu 22.04 |
| 部署运行 | 宿主机独立 systemd 服务，开机自启，可独立升级 |
| 镜像与容器 | 通过 Docker 接口拉取镜像、检查容器，执行厂商 start.sh/end.sh 完成部署与启停 |
| 业务包管理 | 调用核心容器内的 airospkg，完成包安装、启停和回滚 |
| 本地通信 | CLI 通过 Unix Socket HTTP 向 Manager 下发操作、获取结果 |
| 数据与配置 | SQLite 保存任务和恢复状态，manager.yaml 保存业务配置 |
| 外设监控 | airos-device-monitor 随 Manager 交付，在核心容器内采集外设状态 |
| 日志管理 | 容器日志映射到宿主机数据盘上的 `/xlog/log`，Manager 负责滚存，日志所在磁盘使用率超过 80% 时清理历史日志 |

Manager 升级不重建厂商容器。核心镜像提供 airospkg、Python 3、CyberRT 和业务依赖；Manager 安装包提供监控 deb，在启用采集且核心容器缺少监控时安装。

CLI 负责设备身份、认证、平台连接、运行环境兼容性检查及任务编号映射。私有仓库凭据通过本机受限文件提供给 Manager，仅用于拉取镜像，不写入任务或日志。宿主机须安装 Docker CLI；Manager 服务账户须具备 Docker 访问、部署脚本执行、日志清理及创建 systemd 临时服务的权限。

### 1.2 厂商容器接入

厂商提供容器镜像及 start.sh/end.sh，脚本负责网络、设备映射和容器启动顺序。平台部署时，CLI 将脚本交给 Manager，Manager 在 MEC 宿主机执行；厂商自行部署时，在宿主机手动执行相同脚本。Manager 根据标签发现核心容器，检查挂载后提供包管理和监控。手工修改已接入的容器前，按第 6.5.4 节开启维护模式。

| 接入项 | 要求 |
|---|---|
| 容器标识 | 仅核心容器添加 `airos.managed=true`；所有容器添加部署标签，格式见第 2.4 节。自定义筛选标签时同步修改脚本和 manager.yaml |
| 持久化挂载 | 核心包与状态使用两个命名卷；所有容器日志 bind mount 至宿主机 `/xlog/log` 下，首次记录实际挂载，重建时复用 |
| 命令入口 | 默认执行 `airospkg`，沿用容器用户、工作目录和镜像环境；YAML 可覆盖程序路径、执行用户及环境变量 |
| 执行环境 | 镜像 ENV 提供基础环境，所需 PATH、库路径等差异通过 YAML 的 `container.env` 配置；业务启动所需环境由 run.sh 准备 |
| 包启停 | 已接入的业务包由 Manager 启停，厂商移除 ENTRYPOINT 中重复的包自启动逻辑 |
| 容器重启 | start.sh 建议设置 `unless-stopped`，正常运行的容器随 MEC 开机恢复；Manager 随后恢复包和监控 |

Manager 使用 Docker Inspect 核对容器、镜像、启动时间和挂载；异常时继续提供状态接口，经 CLI 上报。具体等待、阻断及恢复规则见第 6.5 节。

**容器发现与命令执行流程：**

1. Manager 连接 `/var/run/docker.sock`，按标签查询全部容器，包括已停止容器。默认 SDK 调用为 `client.containers.list(all=True, filters={"label": ["airos.managed=true"]})`。
2. 零匹配报告未发现核心容器，多匹配报告标签冲突；唯一匹配后保存完整 ID 并核对镜像、状态和挂载。容器运行且检查通过后，才执行包和监控命令。
3. Manager 按第 5.4 节核对进程记录，再通过 Docker Exec 执行 airospkg。执行默认沿用容器用户、工作目录和环境，按 YAML 覆盖 exec_user/env；使用参数数组，不开启交互终端。
4. 修改命令先按第 5.3 节保存执行记录。每次任务前重新 Inspect；容器替换或 Docker 事件重连后重新发现并核对，避免继续使用旧 ID。

下列命令展示等价的查询、核对和执行方式，示例中的 `<container_id>` 使用查询得到的完整 ID：

```bash
docker ps -a --filter label=airos.managed=true --no-trunc
docker inspect <container_id>
docker exec <container_id> airospkg list --json
```

服务通过 Docker SDK 实现上述命令：airospkg_path 指定程序，user/environment 分别使用 YAML 中的账户和环境变量。Docker Exec 不继承入口脚本临时 export 的变量，所需差异写入 container.env；值按完整字符串传入，不展开 `$PATH`。配置见第 6.2 节。

### 1.3 模块与并发

| 模块 | 职责 |
|---|---|
| `control_server` | 提供 Unix Socket HTTP 接口、任务查询和状态事件 |
| `dispatcher` | 校验参数，识别重复请求，持久化任务并唤醒执行线程 |
| `task_store` | 维护 SQLite 任务、阶段、Exec 标识及恢复信息，事务提交结果和包期望状态 |
| `container_client` | 容器发现、启动代次核对、Exec、文件传输、Stats 和生命周期事件 |
| `package_service` | 按顺序执行安装、启停、回滚和开关变更 |
| `deployment_service` | 拉取多镜像、执行厂商脚本、核对部署、切换卷和失败恢复 |
| `airospkg_client` | 组装容器内 airospkg 命令，解析 JSON 和退出码 |
| `state_store` | 数据库内期望状态读写、容器内 item 配置原子更新、恢复时读取库内原配置 |
| `recovery_service` | 核对未完成任务、恢复版本和配置、控制自动启动顺序 |
| `monitor_reader` | 检查监控 deb 安装及进程状态、通过固定命令启停监控程序，读取快照并保存已发现设备清单 |
| `status_reporter` | 汇总容器、包和外设状态，供 CLI 上报 |
| `log_manager` | 核对数据盘及容器日志挂载、滚存日志，按日志所在磁盘使用率清理历史文件并上报异常 |

所有修改由一个工作线程串行执行，顺序为未完成任务恢复、自动启动、新任务。部署切换期间，包和监控的恢复由部署任务统一执行。尚未开始、仅等待容器启动的包任务可让位于部署 start/deploy，已开始或结果不明的修改不能被抢占。

接口、资源采集、快照读取和日志清理独立运行。airospkg 查询与修改共用执行锁，因为查询也可能清理失效运行记录；状态通知和镜像拉取进度通过同一事件接口发送。

## 2. 运行包与交付

### 2.1 包标识与分类

| 项目 | 定义 |
|---|---|
| 文件格式 | tar.gz，单个 bundle 对应一个逻辑运行包 |
| 版本标识 | `name + version + arch` |
| 元数据 | `airos.manifest.yaml`，描述包版本、通道、capability 和 item |
| 操作 | 安装、启停、重启、版本回滚、item 开关 |

平台计算上传文件的 SHA256。名称、版本和架构相同的制品对应固定文件内容，修改后应提高版本号。上传者可选择感知、事件、设备接入、服务、应用或监控标签；标签用于检索，是否显示事件开关由 manifest 中的 item 决定。

一个 bundle 对应一个可独立启动的包。同一 MEC 的同一容器内，同名包只运行一份。包内的 `run.sh` 可以启动多个子进程，但这些进程必须保留在 airospkg 创建的进程组中，才能由 `stop` 一并停止。`run.sh` 负责等待子进程结束，并在退出时停止其他子进程。

### 2.2 bundle 依赖策略

默认 `airospkg bundle` 打包应用自身文件，外部共享库由目标容器提供。厂商须在目标镜像中验证库版本、ABI、加载路径和启动结果。

添加 `--libs` 后，airospkg 用 `ldd` 收集目标发布镜像未提供的共享库；不复制 glibc、加载器和 NVIDIA 驱动库。动态加载（dlopen）的依赖由厂商自行补充，库搜索路径由 run.sh 准备。

### 2.3 上传检查

上传 bundle 时，平台检查归档内只有一个顶层目录，且目录中包含 manifest 和 `run.sh`；按 manifest 校验格式、包名、版本和架构，并通过 `bash -n` 检查启动脚本语法。归档中不得包含越出包目录的路径或链接、设备文件和命名管道。包名和版本以 manifest 为准，文件名可以不同。平台不执行上传程序或加载 `.so`，能否运行仍需在匹配的目标环境中确认。

平台保存 manifest、文件摘要、目标环境和上传者选择的分类。CLI 根据设备环境完成目标环境匹配；Manager 在端侧检查包文件、manifest 及目标容器架构，校验成功后进入安装队列。

平台在上传和发布时按第 3.2 节的标准能力字典校验 capability、item 及归属关系，未知、重复或归属错误时拒绝并返回具体 ID。废弃项保留查询，不能用于新发布。仅随镜像交付的预置包，在厂商接入前提交 manifest 执行相同校验。

### 2.4 多镜像发布与厂商脚本

厂商向镜像仓库推送镜像，在平台登记一套发布版本：发布名称、版本、架构、镜像列表（每项包含唯一 key、仓库地址和 tag）、start.sh、end.sh。SDK、CyberRT、Python 等基础依赖随镜像交付；兼容环境中的单包更新继续使用 bundle OTA。镜像 tag 用于选版，发布时平台解析并固定仓库 digest，Manager 按 digest 拉取，保证重试及回滚使用相同内容。

镜像列表和两份脚本组成一个不可变的发布版本，修改后重新发布。平台检查必填项、脚本语法并保存摘要，有发布权限的人员确认后下发；Manager 执行后仍须检查实际容器。

| 脚本约定 | 要求 |
|---|---|
| 执行入口 | Manager 以参数数组执行 `/bin/bash <固定版本目录>/start.sh` 或 end.sh，工作目录为该版本目录；脚本前台完成容器操作并返回退出码，不在后台继续编排 |
| 输入 | 镜像 key 限小写字母、数字和下划线；为每项生成 `AIROS_IMAGE_<大写KEY>`，值为仓库地址@digest。另传入 `AIROS_DEPLOYMENT_ID`、`AIROS_CONTAINER_PREFIX`、`AIROS_PACKAGE_VOLUME`、`AIROS_STATE_VOLUME` |
| 容器名称与标签 | 每个镜像启动一个对应容器，名称为 `<AIROS_CONTAINER_PREFIX>-<key>`，均加 `airos.deployment=<AIROS_DEPLOYMENT_ID>`；其中唯一核心容器再加 `airos.managed=true`。配套容器不安装 airospkg、不重复添加核心标签 |
| start.sh | 使用传入的镜像和卷名启动容器；核心容器挂载两个命名卷，所有容器将宿主机 `/xlog/log` 绑定到各自日志路径，关闭 Docker 日志副本。配置一致的容器可复用或启动，冲突时报错 |
| end.sh | 按依赖逆序停止并删除本部署容器，允许容器已不存在；仅处理传入前缀和部署标签对应的对象，保留镜像、卷及持久化数据 |
| 检查 | 两个脚本均可重复调用；启动完成后所有声明容器应为 running，有 Docker HEALTHCHECK 时需 healthy。特殊设备和网络就绪检查由 start.sh 在返回前完成 |

脚本示例见第 8.2 节。厂商手工运行时传入相同变量。配套组件的数据卷由脚本保留，数据迁移兼容性由厂商验证；回滚恢复容器版本和核心 package/state 卷，不能撤销外部数据写入。

### 2.5 Manager 安装包与首次部署

Manager 以宿主机 deb 交付，包含程序、Python 依赖、固定辅助脚本、systemd 服务及标准监控 deb。宿主机 Python 3.10 由基础环境提供，第三方 Python 依赖随包隔离安装，不在首次启动或 OTA 时在线执行 pip。Manager、CLI 与厂商镜像分别版本管理；监控 deb 随 Manager 分发。

首次部署使用按设备架构制作的离线交付目录，包含 CLI 和 Manager 安装包、所需宿主机依赖包、厂商镜像归档及 digest 清单、start.sh/end.sh、设备环境配置和固定安装脚本。交付清单记录各文件版本及 SHA256，来源由可信交付渠道确认。安装脚本可重复执行，遇到已有配置、卷或容器时先核对，不覆盖设备身份或已有数据。

| 顺序 | 执行内容 |
|---|---|
| 宿主机准备 | 安装 Docker Engine、Docker CLI 和 Python 3.10 等依赖，挂载数据盘；落实 Docker、CLI、Manager 的挂载依赖及日志目录权限 |
| 安装管理组件 | 本地安装 CLI、Manager deb，创建服务账户、目录和 systemd 服务；写入厂商环境覆盖配置，首次安装结束前不自动启动服务 |
| 配置设备接入 | 由 CLI 配置平台地址、设备身份及认证，凭据独立注入设备，不固化到通用交付包 |
| 部署厂商容器 | 导入并核对镜像，使用交付脚本及第 8.2 节变量创建容器和两个命名卷，保留空卷首次复制行为 |
| 启动与接入 | 启动 CLI、Manager 并设置开机自启；Manager 初始化任务库、核对核心容器和包，按 enabled 安装并启动监控，CLI 上报版本及首份状态 |

厂商在首次启动 Manager 前确认业务包的实际运行状态，Manager 据此初始化 desired_running。预置但停止的包保持停止，后续使用包启动操作启用。首次安装完成不等于业务已运行，平台以实际快照为准。后续镜像 OTA 前，按第 8.5 节登记自部署的镜像、脚本及卷。

### 2.6 Manager 自身 OTA

平台发布独立的 ManagerRelease，包含版本、宿主机架构与系统要求、兼容 CLI/本地接口版本、数据库升级及回退兼容范围、deb 文件及 SHA256。版本内容发布后固定，下载授权及摘要通过 CLI 已认证的平台连接获取。Manager 安装包、依赖和升级脚本均来自受控发布，不接受厂商任务携带任意宿主机命令。

平台通过既有任务通道下发 `action=manager.upgrade` 和 `payload={release_id: ...}`。CLI 下载核对发布信息和 deb 的 Package、Version、Architecture；任务及原/目标版本、下载文件、升级阶段、固定 systemd 执行单元名称持久化在 CLI 侧。该任务由 CLI 调用随 CLI 交付的固定宿主机更新程序执行，不提交 Manager 的 `/v1/operations`；task_id 为升级记录的关联标识。

| 阶段 | CLI 与宿主机更新程序处理 |
|---|---|
| 准备 | 先检查待恢复任务，需显式恢复时结束本次升级，使用既有恢复流程处理后再下发；通过后对设备管理操作加独占锁，暂停转发新修改，保存上一版完整 deb 和原 maintenance 值，核对磁盘空间、包管理锁、版本及回退兼容性 |
| 等待空闲 | 通过固定配置更新流程原子设置 maintenance=true，重载后确认生效；核对所有已开始的操作、Docker Exec 和宿主机脚本均已结束且结果已确认，已接受但未开始的普通队列保留。恢复仍在执行时等待；若转为 NEEDS_RECOVERY，停止本次升级准备，不强行终止或继续安装 |
| 停服备份 | 停止 Manager 并确认进程退出，保留业务及监控进程；使用 SQLite 备份接口生成一致的 manager.db 副本，保存 manager.yaml、初始化标记和原版本。不能只复制运行中的主库而遗漏 WAL |
| 安装 | 以独立 systemd 一次性服务运行固定更新程序，取得宿主机包管理锁，以 root 安装已校验的本地 deb；安装脚本保留配置、数据库、镜像、卷和日志，抑制包安装过程自动启动 Manager |
| 启动核对 | 在 maintenance=true 下启动新 Manager，事务执行兼容的数据库迁移；在 60 秒内核对目标版本、Socket、原任务可查询及数据库可读写。核心容器原有故障单独上报，不作为升级新产生的失败 |
| 完成或恢复 | 通过后恢复原 maintenance 值并确认重载生效，CLI 补拉快照、恢复任务同步；未通过时先确认安装进程结束，再停新服务、安装原 deb、恢复配置及一致数据库备份，启动旧服务并核对。旧版核对通过后同样恢复原 maintenance 值、确认生效，再解除本次升级限制及恢复任务同步 |

升级执行服务独立于 CLI、Manager 运行，执行阶段和退出结果落盘；CLI 重启或网络断开后按原 task_id、执行单元和实际安装状态继续核对，不重复安装。整机中断后也先核对原安装阶段和包管理状态，再恢复；结果未明时保留设备修改限制。Manager deb 的服务停止不能连带停止容器、监控或仍需核对的临时脚本。

安装前检查失败或等待期间出现必须显式恢复的任务时，尚未改变现场则直接报告 FAILED；已进入维护则由 CLI 恢复原 maintenance 值并确认生效，解除本次升级增加的限制，再报告 FAILED 及具体原因。原有任务的待恢复状态和限制保持不变，继续通过既有恢复入口处理。恢复配置或核对结果不明时保留本次升级限制并报告 NEEDS_RECOVERY，不能仅因尚未安装就直接解锁。

进入升级维护后，已开始的命令核对结束，已接受的 deployment.adopt 也须完成，普通队列保留；停服备份至版本核对完成期间不执行新的修改、业务恢复或监控安装。新版本在维护状态下仍沿用原查询接口；自检不得依赖退出维护后才运行的业务。恢复旧数据库前须停止新服务，确保升级窗口内没有接收或执行新修改。备份恢复同时处理 SQLite 的 WAL/SHM，不能把旧主库与新 WAL 混用。

可自动回退的发布只允许兼容旧版的数据库变更，迁移事务失败须保留原库。破坏旧版读取或任务语义的迁移不得作为普通 OTA 发布，应安排专门维护迁移。业务卷和容器不随 Manager 版本回退；容器内已安装的兼容监控沿用，不因 Manager 升级强制替换。

CLI 上报升级阶段、当前/目标版本和错误。只有目标版本完成核对且恢复原维护状态后任务才为 SUCCEEDED；恢复旧版成功时原升级为 FAILED，并记录实际版本与恢复结果。旧版也无法启动或安装状态不明时为 NEEDS_RECOVERY，保持维护和修改限制，由 CLI 上报，保留安装包、备份及日志。

## 3. 本地数据与文件

### 3.1 目录

宿主机目录：

| 路径 | 用途 |
|---|---|
| `/opt/airos/manager/` | Manager 程序和随程序分发的配置读写、运行记录校验脚本 |
| `/opt/airos/manager/components/` | Manager 安装包自带的 airos-device-monitor deb 及版本、架构和摘要信息 |
| `/etc/airos/manager.yaml` | 可选的容器筛选、执行用户、程序路径、环境变量、超时与监控配置覆盖项 |
| `/etc/airos/manager.enrolled` | 管理数据初始化标记，用于识别数据库意外丢失 |
| `/run/airos-manager/control.sock` | CLI 与 Manager 的 HTTP Socket |
| `/var/lib/airos/transfer/<request_id>/` | CLI 下载目录 |
| `/var/lib/airos-cli/manager-updates/<task_id>/` | CLI 管理的 Manager 升级文件、原版本 deb、配置与数据库备份、执行结果；成功确认后保留最近一次可回退资料，待恢复任务不清理 |
| `/var/lib/airos-manager/manager.db` | SQLite 任务、恢复信息、包期望状态和容器运行记录 |
| `/var/lib/airos-manager/staging/<request_id>/` | 待安装的业务 bundle 或标准监控 deb 文件副本 |
| `/var/lib/airos-manager/releases/<release_id>/` | 校验后保存的多镜像清单、start.sh 和 end.sh，运行及回滚期间保留 |
| `/xlog/log/` | 数据盘上的统一日志目录，核心和配套容器共享映射，由 Manager 统一滚存清理 |
| `/xlog/log/manager/` | Manager 及部署脚本日志 |
| `/xlog/log/cli/` | CLI 日志 |

核心容器挂载：

| 宿主机来源 | 容器内挂载目标 | 内容 |
|---|---|---|
| 命名卷 `airos-package`（卷名可自定义） | `/home/airos/os/package` | 各包版本目录、current、previous 和 run.json |
| 命名卷 `airos-state`（卷名可自定义） | `/var/lib/airos` | state.yaml、监控配置、进程记录及快照、容器安装临时文件 |
| bind 目录 `/xlog/log` | 厂商指定，例如 `/var/log/vendor` | 所有容器共享的日志目录，位于宿主机数据盘 |

包与状态使用两个命名卷，保留首次复制镜像目录内容的默认行为。所有容器共享 bind 来源 `/xlog/log`，容器内路径由厂商决定；部署前核对数据盘挂载及目录权限。厂商保证日志文件或程序子目录不重名，不写入保留的 manager/、cli/ 目录。Manager 按实际挂载检查，重建及回滚保留日志；容器可写层和 package/state 卷不存持续日志。滚存规则见第 6.6 节。

首次纳管已有容器时先核对挂载；原容器内的包、配置和历史日志由厂商在停服窗口分别迁入命名卷及数据盘日志目录。Manager 通过 Inspect 保存卷名和日志 bind 来源。镜像、卷或日志路径发生非当前部署任务预期的变化时暂停修改，待核对后更新记录；受控切换按第 5.5 节处理。

CLI 下载使用 `.part` 临时文件，校验摘要后改为正式文件。Manager 复制到宿主机 staging，校验并持久化，再将任务写入 SQLite，返回接收确认。此时 CLI 可删除自己的下载副本。Manager 执行时通过 Docker 文件接口复制到容器 `/var/lib/airos/staging/<request_id>/`，校验后调用安装命令。宿主机副本是容器重建后重新传输的来源。

运行配置通过 Docker Exec 执行 Manager 自带的固定 Python 脚本更新，脚本随执行传入容器，使用容器 Python 3 运行。请求数据经标准输入传递，脚本仅处理约定路径，原子替换文件并返回 JSON。宿主机通过容器执行入口访问卷内数据；Manager 的期望状态和恢复信息统一保存在宿主机数据库中。

### 3.2 能力与运行期配置

平台维护标准能力字典，capability 表示能力分组，item 表示该分组下可控制的标准能力项。厂商只选择实际支持的标准 ID，在 manifest 中声明；中文名称和能力定义由平台统一维护。

| 字典对象 | 字段与示例 |
|---|---|
| capability | 全局唯一 id、中文名称、定义、状态；例如 `traffic.event` / 交通事件 |
| item | 全局唯一 id、所属 capability_id、中文名称、定义、状态；例如 `event.red_light` / `traffic.event` / 闯红灯事件检测 |
| item | `event.speeding` / `traffic.event` / 超速事件检测，定义为检测车辆超过指定道路限速的事件 |

字典状态分为启用和废弃，由平台有维护权限的人员管理。每项定义须明确检测或提供的业务含义，例如 `event.red_light` 表示检测车辆违反交通信号灯通行的事件，而不是识别信号灯颜色。平台维护字典变更记录，厂商新增能力先提交定义，经确认登记后才能声明。

capability 和 item ID 使用点分层级，格式为 `[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+`，如 `traffic.event`、`event.red_light`。标准 ID 不带厂商前缀，同义能力使用同一 ID；ID 发布后不改义、不复用，中文名称和说明可完善。废弃项保留历史名称和映射。新增项默认关闭；确需改义或重命名时登记新 ID，按新增与移除处理，不自动继承旧项开关。

一个 item 只归属一个 capability；一个包内 capability 不重复，item 也不能跨分组重复声明。不同厂商和包可以实现同一标准 item，平台按提供方、包及版本分别展示与控制。包内开关仍以 item ID 定位，厂商不在 ID 中编码包名、版本或设备号。

业务包声明示例：

```yaml
schema: airos.manifest/v1
package: {name: traffic-event, version: 1.1.0, arch: amd64}
runtime:
  inputs: [/airos/perception/obstacles]
  outputs: [/airos/message/generated]
capabilities:
  - id: traffic.event
    items: [event.red_light, event.speeding]
```

无 capability 的 bundle 仍支持整体启停和更新；有 capability 但无 item 时只展示能力；声明 item 才显示开关。

平台校验所有声明 ID 已登记、归属准确且未重复，字典只规定标准含义，实际实现须由厂商按定义验证。Manager 离线读取 manifest 并校验请求项属于当前包，不内置中文字典，也不联网查询字典；开关协议和 state.yaml 保持原结构。

`state.yaml` 沿用 airospkg 已实现格式：

```yaml
packages:
  traffic-event:
    items:
      event.red_light: {enabled: true}
      event.speeding: {enabled: false}
```

Manager 先检查请求中的全部 item 是否由当前包声明，再一次性更新 `packages.<name>.items`。包进程启动时从环境变量 `AIROS_PACKAGE_NAME` 获取包名，读取自己在 `state.yaml` 中的配置；开关值必须为布尔值，未配置的 item 按关闭处理。文件无法读取或 YAML 格式错误时，支持开关的包应输出错误并退出。

C++ 程序使用 yaml-cpp，Python 程序使用 PyYAML 读取配置；多进程包可分别读取，也可由启动入口读取后传递给子进程。

Manager 直接读取 airospkg status 返回的 effective：包进程组运行且 item.enabled=true 时生效，不参与通道或业务结果判定。

更新 `state.yaml` 时，固定脚本在容器内获取文件锁，读取并修改对应包配置；写入同目录临时文件，执行 `fsync`，重命名替换并同步父目录。文件缺失时，Manager 在启动包前创建 `packages: {}`，item 默认关闭；已有文件不可读或格式损坏时报告错误并暂停相关包启动。包进程只读取配置，实际 item 值以该文件为准。

### 3.3 统一数据库

`manager.db` 保存 Manager 的持久化管理数据：

| 表 | 主要字段与用途 |
|---|---|
| `operations` | 请求、排队顺序、执行阶段、恢复信息和结果，字段见第 3.4 节 |
| `package_desired` | `package` 主键、`desired_running`（0/1），保存各包期望运行状态 |
| `container_runtime` | 已核对的宿主机启动标识、容器 ID、镜像 ID、StartedAt 和卷标识 |
| `device_inventory` | 以 `type + ip` 为主键，保存已发现外设、来源通道、最后接收时间及最后确认状态 |
| `deployments` | 当前及上次部署的发布版本、镜像 digest 列表、容器名称/ID、核心 package/state 卷及各容器日志 bind 路径、原期望状态快照及期望启停状态；首次可为空 |

package_desired 保存业务包的自启动要求：true 表示 Manager、MEC 或容器重启后应恢复运行。启动、停止和安装成功时，期望值与任务结果同事务提交；重启、回滚及开关操作保留原值。首次接入根据身份已确认的实际进程初始化，查询失败不写入，成功的空列表有效。监控由 device_monitor.enabled 单独控制。

实际包版本和 PID 从 airospkg 查询，容器实际状态从 Docker Inspect 查询。`container_runtime` 作为已确认的运行代次记录，用于识别容器变化。item 的当前配置保留在卷内 `state.yaml`，数据库仅在操作恢复信息中保存变更前的配置。

标记和数据库均不存在时，Manager 自动初始化：原子写入并同步 manager.enrolled，再事务建表，不要求容器已部署。发现并核对核心容器后，再写入 container_runtime 和初始 package_desired。此后监控安装失败不撤销已完成的初始化。

标记存在而数据库缺失、损坏或建表未完成时，暂停修改和自动启动，要求维护人员恢复数据库或明确重新纳管；数据库存在而标记缺失时报告状态不一致，确认后补齐标记。标记只表示已初始化管理数据，设备身份仍由 CLI 管理。标记和数据库同时丢失时，本地无法区分历史部署与首次部署。

### 3.4 持久化任务与恢复记录

SQLite 使用 WAL 和 `synchronous=FULL`，数据库及其 WAL/SHM 辅助文件保存在同一宿主机本地目录，由 SQLite 管理。每次修改命令执行前提交阶段与恢复信息，命令返回后提交观察到的结果。软件包文件保存在 staging，任务库中保存路径和摘要。

| 字段 | 内容 |
|---|---|
| `seq / request_id` | 入队顺序及 CLI 提供的唯一请求 ID；平台任务映射由 CLI 保存 |
| `request_hash / action / payload` | 规范化参数摘要、操作和完整参数 |
| `status / phase` | 任务状态、当前执行阶段 |
| `package / target_version` | 目标包和版本 |
| `artifact_path / sha256` | 宿主机安装文件及摘要 |
| `container_id / started_at / volumes` | 本次执行关联的容器启动代次和卷 |
| `old_version / old_running / old_desired / old_desired_present` | 操作前版本、实际运行、期望值及期望记录是否存在 |
| `old_package_config / old_config_present` | 原包在 state.yaml 中的配置内容（JSON）及原配置是否存在 |
| `intended_desired / observed_result` | 目标期望状态和执行后观察到的结果 |
| `exec_step / exec_id / exec_state` | 当前修改步骤及其 Docker Exec 标识、创建、启动、结束状态；恢复步骤同样记录 |
| `deployment_id / old_deployment / script_unit` | 镜像任务的目标部署、旧部署恢复记录及宿主机脚本 systemd 服务名；bundle 任务留空 |
| `result / recovery_error / timestamps` | 结果、恢复错误和各阶段时间 |

任务状态为 `ACCEPTED、RUNNING、RECOVERING、SUCCEEDED、FAILED、NEEDS_RECOVERY`。bundle 的 NEEDS_RECOVERY 限制对应包；部署任务的 NEEDS_RECOVERY 阻断整套容器及包修改，保留 deployment.recover 入口、状态接口和可用采集。

对 request_id 加锁后先查询已有记录：参数相同直接返回原状态，不重新读取文件、不占新队列容量；参数不同返回 REQUEST_CONFLICT。仅新请求检查接收条件、复制校验文件并入库，数据库唯一约束防止重复写入。未入库的孤立 staging 文件定期清理。

SUCCEEDED/FAILED 的任务及恢复信息默认保留 30 天，非终态任务不按时间清理。未被引用的安装副本在终态后清理。当前、上一部署和待恢复任务引用的镜像、脚本、卷及监控 deb（含版本、架构和摘要）持续保留；deployments 不随原任务过期删除，解除引用后才允许清理恢复资料。

## 4. 本地交互接口

### 4.1 请求接收与状态查询

CLI 与 Manager 位于同一宿主机，使用 Unix Socket HTTP。Socket 所在目录及文件权限限制为 Manager 和 CLI 服务账户可访问。

| 方法与路径 | 行为 |
|---|---|
| `POST /v1/operations` | 接收操作，返回 HTTP 202 和请求 ID |
| `GET /v1/operations/{request_id}` | 查询 SQLite 中的任务状态、阶段、恢复情况和最终结果 |
| `GET /v1/events?stream_id=<id>&after=<seq>&wait=20` | 长轮询任务结果与快照事件，空闲 20 秒返回 |
| `GET /v1/snapshot` | 返回实时快照，供 CLI 启动或重连时同步 |

本地接口先启动，容器未就绪时仍提供状态查询。新请求按下列条件接收；已存在的 request_id 始终先按第 3.4 节去重：

- 数据库不可用：拒绝新修改，返回 HTTP 503。
- 维护模式：拒绝新修改；仅允许在既有命令全部结束后执行 deployment.adopt，登记厂商手工修改后的现状。
- 无容器或容器未运行：允许 deployment.deploy、start/restart；包请求可持久化等待，waiting_reason 记录原因。
- 挂载或公共执行环境异常：拒绝 bundle、monitor 修改；明确用于修复的部署操作按第 5.5 节检查后执行。
- 部署处于 NEEDS_RECOVERY：只允许 deployment.recover；单包待恢复只限制该包。

Manager 将请求、执行阶段和结果持久化到 manager.db，提交后通过事件接口通知 CLI。通知包含 `stream_id`、递增的 `seq`、类型及 request_id；任务状态和结果通过数据库查询接口获取。`stream_id` 标识 Manager 本次服务实例，CLI 携带上次收到的 stream_id 和 seq 继续获取通知。服务实例改变或通知序号超出保留范围时，返回 `reset=true`，CLI 拉取完整快照，并查询平台尚未完成的请求，恢复状态同步。

普通等待队列最多 32 项，满时返回 PACKAGE_BUSY。另预留一个位置供解除当前阻塞的部署或恢复请求（deployment.deploy、deployment.start/restart、deployment.recover 及 bundle.recover）使用；只在前一修改已结束并完成核对后执行，不能绕过维护、数据异常或恢复限制。

维护模式下的 deployment.adopt 不受普通队列容量限制，同类请求最多待执行一项；既有命令结束且无待恢复任务时优先登记，不等待暂停中的普通任务。

通知保留最近 1000 项，请求体上限 256 KiB，文件通过本地路径传递。CLI 接收确认超时默认 60 秒，超时后查询原请求；长轮询等待 20 秒。修改、查询命令超时分别默认 600 秒和 10 秒，可通过 YAML 覆盖。

Docker Exec 超时或连接中断时，Manager 保留 Exec ID 并查询其运行情况。HTTP 超时仅表示调用方未收到结果；修改命令仍在执行时，该任务保留运行状态，后续修改等待核对完成。

### 4.2 操作请求

以下为 CLI 已下载完成后发送给 Manager 的 bundle 安装请求：

```json
{
  "request_id": "req-001",
  "action": "bundle.install",
  "payload": {
    "artifact": {
      "name": "traffic-event",
      "version": "1.1.0",
      "arch": "amd64",
      "local_path": "/var/lib/airos/transfer/req-001/traffic-event.tar.gz",
      "sha256": "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
    },
    "start": true
  }
}
```

| action | 参数 | 执行方式 |
|---|---|---|
| `bundle.install` | `artifact`、可选 `start`；缺省保持原运行状态，首次安装缺省停止 | 容器内 install，按目标状态 run/stop |
| `bundle.start/stop/restart` | `package` | airospkg run/stop |
| `bundle.rollback` | `package`、可选 `version` | rollback；未指定则切 previous |
| `bundle.items` | `package`、`items: {item_id: bool}` | 原子写卷内 state.yaml，运行中则重启 |
| `bundle.recover` | `original_request_id` | 使用新的 request_id，引用原请求重试恢复，完成后解除该包的待恢复状态 |
| `monitor.install` | 无业务参数 | 从 Manager 自带 deb 安装或修复监控，随后按 enabled 启动；不接收外部文件路径或下载地址 |
| `monitor.restart` | 无业务参数 | 核对监控进程身份后停止并启动，enabled=false 时返回 MONITOR_DISABLED |
| `deployment.deploy` | `release` | 首次部署或多镜像 OTA，pull 全部镜像并执行脚本，见第 5.5 节 |
| `deployment.adopt` | `release`、实际 `deployment_id`、`container_prefix` | 登记厂商手工部署的发布与恢复资料，检查通过后保存，不重建容器 |
| `deployment.start/stop/restart` | 无业务参数，使用已登记部署 | 使用保存的脚本及原卷启动、停止或重启整套容器 |
| `deployment.rollback` | 无业务参数 | 切回保存的上一部署及其卷 |
| `deployment.recover` | `original_request_id` | 核对中断步骤并重试原部署任务的恢复，不能使用 bundle.recover 替代 |

CLI 确认设备、权限和运行环境，为操作提供固定 request_id，重试复用原 ID。Manager 核对包元数据和摘要，local_path 解析后须位于 CLI 下载目录内；副本及任务落盘后才返回 HTTP 202。CLI 持久化平台 task_id 与 request_id 的映射，Manager 始终用 request_id 返回结果。

monitor.install 只读取 Manager 自带的监控 deb，核对 Package、Version、Architecture 和随安装包提供的摘要，复制到宿主机 staging 后记录操作及逐条 Exec。首次接入由 Manager 自动创建内部安装操作，显式 monitor.install 用于后续修复或更新；镜像部署中的安装直接作为当前任务步骤执行，无需 CLI 提交安装子请求。业务恢复字段仅用于 bundle，deb 按第 6.1 节核对 dpkg 状态，不调用 bundle.rollback/recover。

bundle 目标版本已存在时，安装操作返回 `VERSION_ALREADY_INSTALLED` 和当前版本，后续通过启动或回滚操作选择已安装版本。版本内容修改后应发布新版本。

镜像操作使用相同请求格式，release 包含发布版本、镜像列表及脚本：

```json
{
  "request_id": "req-deploy-001",
  "action": "deployment.deploy",
  "payload": {
    "release": {
      "id": "vendor-a-4.1",
      "arch": "amd64",
      "images": [
        {"key": "core", "image": "registry.example.com/vendor/core", "tag": "4.1", "digest": "sha256:<core_digest>"},
        {"key": "cache", "image": "registry.example.com/vendor/cache", "tag": "7", "digest": "sha256:<cache_digest>"}
      ],
      "start_script": {"local_path": "/var/lib/airos/transfer/req-deploy-001/start.sh", "sha256": "<start_sha256>"},
      "end_script": {"local_path": "/var/lib/airos/transfer/req-deploy-001/end.sh", "sha256": "<end_sha256>"}
    }
  }
}
```

Manager 校验发布格式、脚本摘要和本地路径，将清单和脚本保存到 releases 后确认接收，执行阶段再拉取镜像。deployment.adopt 核对发布资料与实际镜像、容器名、标签和挂载，成功后登记现状，不重建容器。厂商自部署可直接使用包管理；平台首次替换容器前须完成登记，确保旧部署有可用的恢复脚本。

接收成功响应：

```json
{
  "request_id": "req-001",
  "status": "ACCEPTED",
  "phase": "QUEUED"
}
```

### 4.3 结果与状态

```json
{
  "request_id": "req-001",
  "status": "SUCCEEDED",
  "code": "OK",
  "message": "",
  "data": {
    "package": "traffic-event",
    "current_version": "1.1.0",
    "running": true,
    "restored_previous": false
  }
}
```

正常任务状态为 `ACCEPTED → RUNNING → SUCCEEDED/FAILED`，中断任务进入 `RECOVERING`，恢复失败进入 `NEEDS_RECOVERY`。失败原因写入 `code/message`，`data` 返回实际版本、运行状态及原版本恢复结果。查询响应还包含 phase、排队原因、关联容器 ID 和更新时间。request_id 尚未接收或已过保留期时返回 `NOT_FOUND`。

CLI 上报待下发、下载进度及完成情况；Manager 上报本机执行阶段，镜像任务包含拉取和部署检查。响应超时时平台显示“待核对”，按原 request_id 查询，不能据此认定任务失败。

| 错误码 | 含义 |
|---|---|
| `INVALID_ARGUMENT` | 请求字段、包名或路径不合法 |
| `ARTIFACT_INVALID` | 文件摘要、包元数据或归档结构不符 |
| `REQUEST_CONFLICT` | 同一请求 ID 对应不同参数 |
| `ARCH_MISMATCH / CONTAINER_CHANGED` | 包架构与容器不符，或原请求对应的容器环境已变化 |
| `CONTAINER_UNAVAILABLE / MOUNT_MISMATCH` | 容器不可用、匹配不唯一或持久化卷不符 |
| `VERSION_ALREADY_INSTALLED` | 指定版本已存在 |
| `PACKAGE_BUSY` | 操作队列已满 |
| `PACKAGE_START_FAILED / PACKAGE_STOP_FAILED` | 进程组启动或停止失败 |
| `ITEM_NOT_DECLARED` | 非法能力项 |
| `INSTALL_FAILED / RESTORE_FAILED` | 安装失败或恢复旧版本失败 |
| `RECOVERY_REQUIRED` | 该包存在需处理的恢复任务 |
| `COMMAND_TIMEOUT` | 子进程超时，需核对实际状态 |
| `IMAGE_PULL_FAILED / SCRIPT_FAILED / DEPLOYMENT_CHECK_FAILED` | 镜像拉取、脚本执行或部署检查失败，结果附阶段及受影响容器 |
| `DEPLOYMENT_NOT_REGISTERED / DEPLOYMENT_RECOVERY_REQUIRED` | 缺少发布脚本记录，或部署恢复未完成，需登记或恢复后再修改 |
| `INTERNAL_ERROR` | 非预期异常；详细堆栈仅写本地日志 |

## 5. 包管理与镜像部署流程

### 5.1 bundle 安装与 OTA

1. CLI 下载并校验文件，将宿主机路径发送给 Manager。Manager 完成持久化接收，任务进入 `ACCEPTED/QUEUED`。
2. 执行线程核对容器启动代次、挂载卷及运行记录，读取原版本、实际运行状态、期望状态和该包 item 配置。将原配置内容、原期望值、记录是否存在等恢复信息及 `PREPARED` 阶段在同一事务中写入数据库。
3. 通过 Docker 文件接口传输到容器 staging，检查摘要和执行账户读取权限，记录 `TRANSFERRED`。原包运行时记录 `STOPPING` 后执行 stop，确认停止后记录 `STOPPED`；停止失败保留原版本和配置，报告实际进程状态，进程状态无法确认时进入 `NEEDS_RECOVERY`。
4. 根据新 manifest 生成该包配置：同名 item 保留原值，新增 item 默认关闭，移除项从配置中清理。写入配置前记录 `CONFIGURING`，调用固定脚本更新卷内 state.yaml。
5. 记录 `INSTALLING`，通过 Exec 执行 `airospkg install`。Manager 已停止原包，安装命令完成后由 Manager 决定启动。安装成功后核对 current 指向和 manifest，记录 `INSTALLED`。
6. 按 `start` 参数决定启动；缺省保持操作前实际运行状态。记录 `STARTING` 后执行 run，通过 status 确认目标版本和期望运行状态。airospkg 检查的是进程存活，业务能力实际有效性由业务验证。
7. 验证成功后，在同一数据库事务中更新 package_desired、任务结果及 `SUCCEEDED` 状态，提交后通知 CLI，并清理宿主机和容器内安装副本。
8. 配置写入、安装或启动失败时，记录 `RECOVERING`。确认修改命令已结束后，停止失败版本、恢复原包配置，按明确的原版本执行回滚，再恢复原期望值及原运行状态。恢复成功后原任务为 `FAILED`，结果附恢复情况；恢复失败保留 `NEEDS_RECOVERY`。

下载、传输和文件检查均在停止旧包前完成。首次安装缺少旧版本时，失败恢复为停止状态，恢复原配置并移除本次新增的期望启动项，已解包内容保留供排查。恢复始终使用持久化的原版本号，避免 previous 在失败切换中变化。若 current 已是原版本则跳过切换；原版本目录损坏或 current 缺失导致现有 rollback 无法执行时，保留待恢复状态，交维护人员修复。

期望状态与任务成功结果在数据库内原子提交，事务中断时两者保持原值。数据库事务覆盖管理记录；容器内文件和进程变更依靠执行阶段及库内原配置进行恢复。容器实际更新完成、结果事务提交前退出时，按第 5.3 节核对实际结果再提交。

### 5.2 启停、回滚与能力开关

| 操作 | 处理 |
|---|---|
| 启动 | 已运行时跳过 run；否则执行 run；确认运行后均持久化 `desired_running=true` 并提交结果 |
| 停止 | stop，无运行进程视为成功；成功后设 `desired_running=false` |
| 重启 | stop 后 run，停止失败不继续启动；保留原期望运行状态 |
| 回滚 | 先将显式版本或 previous 解析为固定目标版本，保存原状态，停止原包，整理 item，再 `rollback --version`；按原运行状态启动 |
| 开关 | 一次校验全部 item，整体写入；原包运行则 stop/run，停止中则只更新配置 |

启停、重启、回滚和开关变更同样先保存操作意图和执行阶段，完成时将任务结果及所需的期望状态变更在同一事务中提交。回滚版本时，只保留目标版本仍声明的同名 item；目标版本包含、但当前配置缺少的 item 默认关闭。回滚失败时恢复操作前版本和配置，回滚成功保留原期望运行状态。

开关配置写入成功后持久化 `CONFIG_APPLIED`，再按原运行状态重启。重启失败时保留新开关并报告启动失败，页面根据实际 `effective` 展示；写入后、CONFIG_APPLIED 提交前中断时，按配置内容核对是否已应用，保持同一请求的开关目标。desired_running 保留原值。

以下为容器内命令示例，按 container.log_dir 的默认值 `/xlog/log` 展示。厂商使用其他目录时，Manager 将 --log-dir 替换为所配置目录下的 airos 子目录，通过参数数组传入；执行账户及环境同样应用 YAML 覆盖项。

```bash
airospkg install /var/lib/airos/staging/req-001/traffic-event.tar.gz --log-dir /xlog/log/airos --json
airospkg run traffic-event --log-dir /xlog/log/airos --json
airospkg stop traffic-event --timeout 10 --json
airospkg rollback traffic-event --version 1.0.0 --log-dir /xlog/log/airos --json
airospkg status traffic-event --state /var/lib/airos/state.yaml --json
airospkg describe traffic-event@1.0.0 --json
airospkg list --json
```

Manager 以参数数组调用 Docker Exec，关闭 TTY，分别读取 stdout/stderr，同时检查退出码和 `{"code","message","data"}`。空输出、解析失败及非预期异常均保存日志并核对实际状态。airospkg 的启动检查约等待 0.5 秒，持续运行情况由后续采集确认。

### 5.3 任务中断与恢复

每条修改命令均先提交执行阶段和步骤意图，再创建 Docker Exec，将 Exec ID 写库后启动，覆盖安装、启停、配置写入及恢复中的停止、配置还原、指定版本回滚和重新启动。沿用 operations 的单组执行字段：确认当前命令结束并核对实际结果后，先将步骤及结果追加到 observed_result，再在同一事务中写入下一步骤意图并清空旧 Exec 字段；新 Exec ID 持久化后才启动。恢复期间保留最初记录的原版本和原配置。

Manager 再次退出后按当前 exec_step 和 Exec ID 核对，原命令仍运行或状态不明时保持等待。处于创建与启动之间的 Exec 按实际命令状态核对；已结束但结果尚未入库的命令，通过当前版本、配置及进程状态补充判断。仅对确认未达到目标且原命令已结束的步骤重新记录并执行，恢复回滚始终指定原版本。

| 重启时观察到的情况 | 处理 |
|---|---|
| `ACCEPTED/QUEUED` | 检查宿主机文件，按入队顺序继续执行；文件损坏则结束并报告 |
| 原 Exec 仍在运行 | 保持任务和执行锁，等待结束后继续核对 |
| 容器未运行 | 保存任务和恢复信息，等待厂商容器恢复 |
| 尚未修改包或配置 | 核对原包状态后从安全阶段继续 |
| 安装、配置及启动均满足目标，检查结果完整 | 同一事务提交期望状态、结果及 SUCCEEDED |
| 安装或版本回滚任务已修改版本或配置，结果无法确认 | 确认原命令结束后，恢复原版本和该包配置 |
| 已处于 SUCCEEDED/FAILED | 保留结果，按当前期望状态执行正常运行恢复 |
| 已处于 RECOVERING | 按原版本和数据库内原配置继续恢复，重复执行前核对实际状态 |
| 恢复失败、卷变化或任务恢复信息不完整 | 保留 NEEDS_RECOVERY 及错误，暂停该包自动启动 |

Exec 状态不可查询且无法确认命令已结束时，任务保持待核对并阻止新修改，避免两个安装或恢复过程重叠。容器已停止或启动代次改变时，原容器进程视为结束，再检查持久化文件结果。

启动请求根据当前进程核对并补齐 desired_running=true；停止请求确认停止后写 false，均与任务结果同事务提交。重启请求未完成时可在确认旧命令结束后完成一次 stop/run，保留原期望状态。回滚按已记录的固定目标版本处理；开关操作按 CONFIG_APPLIED 和实际配置继续。每类操作均以目标状态核对，避免简单重放整个请求。

维护人员处理环境或文件问题后，通过 `bundle.recover` 引用原请求，重试相同恢复步骤。恢复结果同时写入恢复请求与原请求，成功后解除包的待恢复限制。恢复期间其他包的任务可在确认前一命令结束后继续。

### 5.4 容器生命周期与运行恢复

Manager 启动或容器重新运行时，先核对未完成部署任务及宿主机脚本。镜像切换中的恢复由第 5.5 节负责，已明确停止的部署保持停止；其他情况依次执行：

1. Inspect 唯一目标容器，核对镜像、包与状态卷、日志 bind 来源及数据盘挂载、执行环境和本次启动代次。
2. 打开 SQLite，检查未完成任务关联的 Exec；仍在运行时等待，状态不明时保持待核对。
3. 确认既有修改命令结束后，在首次调用 airospkg 前校验运行记录，处理属于旧容器启动代次的 run.json，将已核对的镜像、启动代次和卷标识写入 container_runtime。
4. 核对未完成任务的实际结果，继续提交或执行恢复。
5. 对无待恢复任务且 desired_running=true 的已安装包，查询实际状态并启动尚未运行的包；期望记录对应的包缺失时报告异常，保留期望值，等待安装或修复。
6. 按第 6.1 节检查监控程序，enabled=true 且已安装时生成配置、校验进程身份并启动；监控故障单独上报，不阻塞业务恢复。
7. 按队列顺序执行待处理任务，发送完整状态。

现有 airospkg 的 run.json 只有 PID、PGID、版本和启动时间，容器重启或重建后，旧 PGID 可能被其他进程复用。Manager 使用固定脚本，在容器内核对记录时间、进程创建时间、进程组及 `AIROS_PACKAGE_NAME/VERSION` 等身份信息。确认属于旧启动代次的记录先清除，再执行查询和启停；清除记录仅删除对应 run.json。身份无法确认时报告异常并暂停该包操作。

运行代次由宿主机 boot_id、容器 ID 和 StartedAt 确定。首次接入同样核对进程身份；仅 Manager 重启且运行代次未变时保留有效记录。该脚本随 Manager 实现，在调用 airospkg 前执行。

自动恢复使用本地任务库和卷内文件，网络恢复后再上报。启动失败记录并报告，保留期望值，每次启动恢复过程只尝试一次；后续由显式启动或恢复操作处理。监控程序依据持久化 YAML 的 enabled 值恢复，默认开启，显式关闭后重启仍保持关闭。

维护模式下继续核对既有命令，已开始的修改或恢复按原流程完成。后续修改及自动启动暂停，仅在全部命令结束后允许 deployment.adopt 登记现状；本地库仍可初始化，首次业务期望及监控安装待退出维护后处理。运行中发现包退出时仅上报，保留期望，不按采样周期循环拉起。

Manager 日志写入 `/xlog/log/manager/airos-manager.log`，CLI 日志位于 `/xlog/log/cli/` 并保存 task_id/request_id 对应关系。airospkg 的 --log-dir 使用 `<container.log_dir>/airos`，其他业务日志路径由厂商配置，通过共享映射落在宿主机 `/xlog/log` 下，统一滚存清理。

### 5.5 多镜像部署、启停与恢复

#### 5.5.1 镜像 OTA

1. **准备**：校验并保存发布资料，确认旧部署已登记且无待恢复包任务；首次无容器时直接部署。Manager 按清单通过 Docker API pull 全部 digest，检查架构、磁盘空间及本地镜像；拉取失败时旧业务继续运行。凭据按注册表地址由 CLI 临时提供，失效时等待 CLI 刷新，不把密码作为持久化请求内容。
2. **保存旧部署**：取得部署修改锁，保存旧镜像、脚本、容器名、卷、package_desired 和实际包清单。调用旧 end.sh 并确认本部署容器全部消失，卷保留；停止不完整时不启动新部署，转入恢复。
3. **准备挂载与启动**：为新 deployment_id 创建空 package 卷；旧 state 卷在容器全部停止后复制为新 state 卷，所有容器日志复用 `/xlog/log`。首次创建两个命名卷并核对数据盘挂载。Manager 记录挂载和脚本环境后运行 start.sh，新镜像首次挂载空 package 卷时复制预置业务包。
4. **检查与恢复业务**：核对本部署每个容器的名称、镜像 digest 对应的本地镜像 ID、标签、运行及健康状态；核心容器唯一且挂载准确、可执行 airospkg。校验运行记录，迁移兼容 item（同名保留、新增关闭），同名包保留原期望；新包按镜像实际启动状态初始化，发布后可用已有包操作调整。新版本移除的包从新期望清单清理，平台预览及结果列出移除项。按期望恢复业务；enabled=true 时安装或复用监控、启动并验证活动快照，false 时跳过监控自动安装、启动及就绪检查。
5. **提交**：检查成功后，在同一事务中提交当前部署、核心容器运行记录、新期望状态及任务成功结果，通知 CLI。保留上一部署的镜像、脚本、package/state 卷和原期望快照供回滚；清理前不能删除当前及上一部署引用的资源。升级前已排队但未开始的 bundle、monitor 请求以 CONTAINER_CHANGED 结束，保持文件和结果供核对，由 CLI 重新匹配新环境后使用新 request_id 下发，避免旧环境操作自动落到新部署。
6. **失败恢复**：确认新脚本已结束，再调用新 end.sh 清理部分创建的容器，确保相关端口和设备已释放。使用旧发布的 start.sh、旧镜像和旧卷重建旧部署，恢复旧期望和包运行；原任务 FAILED 并附恢复结果。恢复失败为 NEEDS_RECOVERY，冻结整套部署修改；首次部署无旧版本时仅清理本次容器，保留错误和文件，不虚构回滚成功。

检查使用 operation_timeout_sec，镜像升级采用停旧启新。脚本退出为零后仍须核对全部容器。enabled=true 且监控缺失时，安装作为部署自身步骤执行，不等待外部请求或释放部署锁；回滚使用旧部署保留的已验证 deb。缺少文件、校验或安装失败时恢复旧部署，失败再用 deployment.recover。已验证的 deb 纳入部署恢复资料。

#### 5.5.2 容器启停及手工运维

start 使用当前发布和原卷，复用配置一致的容器、创建缺失容器；stop 调用当前 end.sh，保留卷和包期望，完成后将部署期望设为停止。restart 先 stop 再 start，复用原卷。

start/restart 在当前任务内按第 5.4 节恢复包和监控，不因原部署期望为停止而跳过；检查完成后同事务提交部署期望为运行及任务成功结果。rollback 使用上一发布、旧卷及其期望快照，先保存当前部署供失败恢复，再按同一检查和提交规则执行。

厂商手工操作前开启维护模式，并等待已有命令结束。只变容器 ID、镜像和挂载不变时，Manager 核对后更新记录；更换镜像、脚本版本或卷时，在维护模式中通过 deployment.adopt 登记，再退出维护。登记不得覆盖未完成的修改及待恢复任务；原环境中尚未开始的包/监控请求按 CONTAINER_CHANGED 结束。普通容器故障由 Docker 重启策略或显式 start 恢复，Manager 不因容器消失自行运行脚本；中断部署按第 5.5.3 节处理。

#### 5.5.3 中断核对

宿主机脚本不使用容器 Exec。Manager 为每次执行生成唯一 systemd 临时服务名，先保存步骤、服务名、参数和环境，再启动独立的 Type=oneshot、RemainAfterExit=yes 服务。服务不随 Manager 重启停止，结果入库后清理；stdout/stderr 追加写入 `/xlog/log/manager/airos-manager-<request_id>.log`，避免同时向 journal 写入大体量业务日志。仅传业务变量及必要 PATH，镜像凭据不传给脚本。

Manager 重启后先查原服务：运行中则等待，确认未启动才创建，已结束则核对容器后记录结果。超时先停止服务及其子进程组，确认结束再恢复；状态不明时禁止并发重跑。MEC 重启后原脚本进程已结束，按保存阶段核对实际结果，再继续或回滚。恢复脚本同样先记服务名，容器事件只更新状态，不触发并行恢复。

stop 已删除部分或全部容器但结果未提交时，核对并删除剩余容器，全部停止删除后提交结果，不自动启动。start/restart 核对当前发布和原卷，补齐未完成的启动。镜像部署恢复使用原任务记录的目标及旧部署，不重新选择上一版本；pull 中断可重拉相同 digest。

## 6. 外设、包与资源监控

### 6.1 轻量监控 deb

airos-device-monitor 是核心容器内的外设采集程序，订阅 CyberRT 并输出 JSON 快照。deb 安装入口为 `/usr/bin/airos-device-monitor`，文件位于 `/opt/airos/device-monitor/`。Manager 安装、启停并读取快照，CLI 转发结果；监控状态在外设区域展示，不计入业务包列表。

程序使用 Python 3 标准库处理配置、文件和进程，复用镜像的 CyberRT Python 接口及 Protobuf，deb 携带消息解析文件。安装不联网补依赖，不引入 Web 框架或容器内 systemd。厂商验证镜像兼容性，环境差异写入 container.env；兼容新增的非监控消息字段不要求更新程序。

监控 deb 随 AirosManager 安装包放入宿主机 `/opt/airos/manager/components/`，厂商无需单独获取。Manager 根据容器架构选择自带文件，校验包名、版本、架构及摘要，保存安装副本后复制到容器 staging，固定以 UID 0 执行 `dpkg -i <deb路径>`；普通业务和监控进程仍使用 container.exec_user 或容器默认用户。root 执行例外仅用于固定监控安装命令。自带文件缺失、不匹配、校验失败或 dpkg/写权限不可用时上报 MONITOR_INSTALL_FAILED，由维护人员修复 Manager 安装或容器环境，不在线补下载。

安装脚本仅安装监控自身文件，不修改业务包或共享库，不自动启动进程。状态、配置及日志目录须允许运行账户读写。更新或修复前，Manager 核对并停止原监控进程，身份不明或停止失败时不继续。安装后核对 dpkg 为 `install ok installed`、版本及入口正确，再生成配置并按 enabled 启动。

生命周期检查复用已完整安装的兼容版本，Manager 升级不强制替换它。显式 monitor.install 以 Manager 自带版本为目标，相同且完整时跳过安装，否则更新或修复。中断后先核对原 Exec 和 dpkg 状态，明确失败后由新请求修复；不循环安装、不执行 apt 修复，dpkg 不承诺原子回滚。

监控入口提供固定的 `start/stop/status` 子命令及 JSON 结果，由 Manager 通过 Exec 调用；start 创建独立进程组并返回，不依赖 Exec 长连接。进程记录 `/var/lib/airos/monitor/run.json` 保存 PID、PGID、进程创建时间和容器启动代次，Manager 每次调用传入当前宿主机 boot_id、容器 ID 和 StartedAt 供核对。命令通过文件锁和进程身份核对保证重复 start 不产生多份进程；旧代次记录只清理记录，身份不明时返回 MONITOR_PROCESS_UNKNOWN，不对不明 PGID 发信号。日志写入 `<container.log_dir>/airos/device-monitor/`，启停与安装同样先记录步骤和 Exec ID。

Manager 使用以下命令管理已安装程序，配置路径固定，日志参数按 container.log_dir 生成，不作为每次平台操作的参数。下例采用默认日志根目录，厂商修改后使用 `<container.log_dir>/airos/device-monitor`：

```bash
airos-device-monitor start --config /var/lib/airos/monitor/config.json --log-dir /xlog/log/airos/device-monitor --json
airos-device-monitor stop --json
airos-device-monitor status --json
```

MEC 或同一容器重启后，检查安装状态并恢复进程，不重复安装。容器删除重建时，包与状态卷不能保存 `/usr`、`/opt` 和 dpkg 数据库中的安装结果，由 Manager 从本地 deb 重新安装；原配置、快照和宿主机日志继续保留。部署所引用的已验证 deb 保持到解除引用，供旧部署离线恢复。

监控程序内置标准通道与解析规则，YAML 的 `device_monitor` 段用于覆盖差异。Manager 补齐采样参数默认值，将参数和通道覆盖项写入容器 `/var/lib/airos/monitor/config.json`，监控仅用标准库读取 JSON，不增加 YAML 依赖；程序与自身规则合并后，按 enabled 配置运行。监控按设备类型和 IP 记录外设状态，同一通道的每条消息只更新其来源 IP 对应的接收时间。

| 设备 | 标准通道 | 消息与 IP 处理 |
|---|---|---|
| 相机 | `/sensor/ipcamera/h264/<相机IP>` | `adu.common.sensor.CompressedImage`；增加可选 `device_ip`；如使用 `Image` 同样扩展 |
| 信号机 | `/airos/device/traffic_light/data` | `os.v2x.device.TrafficLightBaseData`；增加可选 `device_ip` |
| 毫米波雷达 | `/airos/device/radar_out` | `os.v2x.device.RadarObstacles`；复用已有 `header.device_ip` |
| 激光雷达 | 通道名称待接入规范确认，先在监控配置中填写 | `os.v2x.device.PointCloud`；在 `LidarHeader` 增加可选 `device_ip` |

新增 proto 字段使用未占用编号，由设备接入程序填写来源 IP。监控程序校验地址，缺少字段或格式错误时报告协议适配错误。

固定通道直接订阅，相机按上述前缀通过 CyberRT 拓扑发现新增通道，IP 均从消息读取。拓扑接口由厂商在镜像中验证。差异规则通过 channels 配置：name（完整名称）与 prefix（前缀）二选一，message 和 ip_field 指定消息及 IP 字段；按 type 覆盖，其余类型沿用内置规则。激光通道确认前由厂商提供。

### 6.2 外设状态与业务配置

- 监控程序从解析成功且 IP 有效的消息发现设备，按 type + ip 更新 last_seen_at 和快照；从未发过数据的设备无法发现。Manager 将有效快照中的设备合并到 device_inventory。
- 监控程序在采集正常时，默认 10 秒未收到消息就将设备标为数据离线；超时使用单调时钟，last_seen_at 仅用于展示。
- Manager 或监控重启后，历史设备先显示“待确认”。本次实例已报告的设备按快照 online 判断；尚未出现但仍受当前规则覆盖的历史设备，在快照连续有效且 status=OK 达到设备超时后转为离线。
- OK 表示订阅及发现机制正常，无发送端或无消息不算订阅错误。DEGRADED、快照过期或规则已移除时，无法确认的设备显示未知并清除等待计时，恢复后重新计时；仅在活动快照中收到的有效设备数据可确认在线。
- 页面显示数据在线状态，不将无数据直接解释为硬件故障。

宿主机 `/etc/airos/manager.yaml` 保留业务相关的覆盖项。以下为默认值，标准环境下通常无需修改；文件可仅填写与默认值不同的项目。设备 ID、认证信息、平台任务映射和目标环境匹配由 CLI 管理。

```yaml
maintenance: false             # 厂商调试时开启，暂停后续修改及自动启动，继续采集上报
container:
  labels: {airos.managed: "true"}
  airospkg_path: airospkg
  log_dir: /xlog/log             # 核心容器内日志根目录默认值，可由厂商覆盖；必须有对应 bind
  exec_user: ""                 # 沿用容器用户，特殊情况填写用户名或 UID:GID
  env: {}                       # 在容器环境上覆盖指定变量
report_interval_sec: 5
operation_timeout_sec: 600
query_timeout_sec: 10
device_monitor:
  enabled: true                 # 关闭后停止采集，MEC 重启仍保持关闭
  snapshot_interval_sec: 5
  snapshot_timeout_sec: 15
  device_timeout_sec: 10
  channels: []                  # 空列表使用内置标准规则
```

`container.env` 由厂商按镜像填写，用于补齐 airospkg、Python 模块或共享库加载所需的变量。例如程序位于非标准路径时，可仅覆盖以下内容，路径按镜像实际内容填写：

```yaml
container:
  airospkg_path: /opt/vendor/bin/airospkg
  env:
    LD_LIBRARY_PATH: /opt/vendor/lib:/usr/local/lib
    PYTHONPATH: /opt/vendor/python
```

Manager 对所有容器内 Exec 使用同一套环境覆盖，包含 airospkg、配置脚本和快照读取。未配置变量沿用容器环境；已配置变量按完整值覆盖，修改仅作用于后续 Exec 和新启动的包进程。更新环境后，需要重新启动相关包以加载新值。

`container.labels` 用于筛选容器，exec_user 留空时沿用容器用户，工作目录沿用容器默认值。container.log_dir 仅指定 Manager 调用 airospkg 和监控时的容器内日志根目录，厂商可设置为任意已映射的绝对路径；不约束其他业务程序日志目录。两个卷及各日志 bind 通过 Inspect 获取，按第 3.1 节检查。report_interval_sec 控制状态汇总周期，两个命令超时项分别作用于修改和查询。

修改配置后向 Manager 主进程发送 SIGHUP，或重启服务。Manager 先校验整份配置，成功后替换；校验失败保留旧配置并上报原因。maintenance 在领取下一项修改前生效，监控启停动作由执行队列处理。snapshot_timeout_sec 应大于 snapshot_interval_sec。

enabled 控制监控启停，独立于业务包期望；开启后在首次接入或生命周期恢复时启动一次。关闭后跳过自动安装、启动及部署中的监控就绪检查；显式 monitor.install 可修复安装，但仍不启动采集。snapshot_interval_sec 控制快照周期，device_timeout_sec 判断设备离线，snapshot_timeout_sec 由 Manager 判断采集过期。

Manager 将 snapshot_interval_sec、device_timeout_sec、channels 和 `schema: airos.device-monitor-config/v1` 原子写入容器 config.json，作为自动生成的运行副本；人工只改 manager.yaml。监控程序合并 channels 与内置规则。

配置写入及启停共用修改队列，维护或安装期间等待，安装/恢复自身所需配置由该任务写入。enabled 关闭时停止已确认身份的进程，重新开启时检查安装并尝试启动一次；运行中参数变化时重启。普通重载不重试失败的启动，修复后用 monitor.restart 或下一次生命周期恢复处理；配置写入失败可随下一次重载重试。

监控程序按 snapshot_interval_sec（默认 5 秒）及设备状态变化，原子更新 `/var/lib/airos/monitor/device.json`：

```json
{
  "schema": "airos.device/v1",
  "instance_id": "monitor-001",
  "sequence": 42,
  "sampled_at": "2026-12-22T10:00:00Z",
  "status": "OK",
  "errors": [],
  "device": [{
    "type": "camera",
    "ip": "192.168.1.10",
    "online": true,
    "last_seen_at": "2026-12-22T09:59:59Z",
    "channel": "/sensor/ipcamera/h264/192_168_1_10"
  }]
}
```

`instance_id` 每次监控进程启动生成，`sequence` 在本次实例内递增。订阅失败或消息解析异常时输出 `DEGRADED` 和错误列表，进程仍周期更新快照；初始化失败则输出日志并退出。快照默认上限 1 MiB，超限时返回采集错误并报告设备数量。

Manager 校验快照格式，首次连接、容器重启或 instance_id 改变后，须观察同一实例的 sequence 推进才确认活动输出；仅推进时刷新宿主机单调时钟计时。默认 15 秒未推进、读取失败或格式不支持时，保留历史数据并将 online 置为 null，报告采集异常；不能用旧快照继续判断设备在线。

### 6.3 包与资源数据来源

| 数据 | 来源 |
|---|---|
| bundle 当前/上一版本、进程组、CPU、内存、item | `airospkg list/status/describe/versions --json`；包是否运行由实际进程检查确定 |
| 各容器 ID、启动时间、镜像 ID/引用、仓库 digest，核心命名卷 | Docker Inspect，按发布清单及部署标签核对 |
| 各容器 CPU、内存、内存限额及可用的块 IO 指标 | 分别调用 Docker Stats，核心容器详情保留在 container |
| 外设类型、IP、在线状态、最后数据时间 | 监控程序快照；数据库补充历史已发现清单，历史状态按第 6.2 节核对 |
| MEC 整机 CPU、内存、磁盘、GPU | 物理机 CLI 采集，与 Manager 状态一起上报 |

平台区分包、容器和整机三个统计范围。容器 CPU 使用相邻两次 Stats 的 CPU 时间增量计算，按单核 100% 展示；首次采样或计数重置时为 null。内存统一展示 cgroup usage 和 limit，块 IO 速率由计数增量计算，无法获取的指标显示 null。

airospkg 返回 `process.cpu_percent` 和 `process.memory_rss`，后者按字节换算为 MiB；缺少 psutil 等情况下返回 null。CLI 在物理机使用 psutil 等接口采集整机指标，GPU 使用 `nvidia-smi`、Jetson 或厂商接口。采集失败显示 null，保留各自采样时间。

包、容器和外设状态默认每 5 秒汇总，任务完成及外设状态变化时立即通知 CLI；effective 始终使用 airospkg 的结果。

### 6.4 状态上报格式

以下为平台收到的状态示例。Manager 提供 `management`、`deployment`、`containers`、`container`、`packages`、`device_collection` 和 `device`，CLI 补充设备身份 `device_id` 和整机资源 `host_resources`。deployment 包含当前/上一发布、部署 ID 和期望启停状态；containers 为本部署全部容器的名称、ID、镜像、状态、健康及资源列表，container 保留为核心容器详情，兼容包管理视图。厂商自部署但未登记时 deployment=null，仍采集带核心标签的容器；配套容器按同一部署标签发现。

`management` 表示本机接入及执行条件，规则见第 6.5 节；version 为正在运行的 Manager 程序版本，由程序提供，不能只取已安装 deb 版本代替。`device` 是外设列表，`device_collection` 表示外设采集状态；online 为 true/false 表示当前已确认的在线/离线，null 表示待确认或采集过期，历史 last_seen_at 保留。下例省略 deployment 和 containers 的重复详情。

```json
{
  "event_type": "mec.snapshot",
  "device_id": "mec-001",
  "sampled_at": "2026-12-22T10:00:00Z",
  "management": {
    "version": "1.0.0",
    "status": "READY",
    "code": "OK",
    "message": "",
    "maintenance": false,
    "packages_sampled_at": "2026-12-22T10:00:00Z"
  },
  "container": {
    "id": "container-001",
    "status": "running",
    "started_at": "2026-12-22T09:00:00Z",
    "image_ref": "vendor-airos:4.0",
    "image_id": "sha256:<image-config-digest>",
    "repo_digest": "vendor-airos@sha256:<manifest-digest>",
    "volumes": {
      "/home/airos/os/package": "airos-package",
      "/var/lib/airos": "airos-state",
      "/var/log/vendor": "/xlog/log"
    },
    "resources": {
      "cpu_percent": 35.2,
      "memory_usage_bytes": 1073741824,
      "memory_limit_bytes": 8589934592
    }
  },
  "packages": [{
    "name": "traffic-event",
    "status": "RUNNING",
    "code": "OK",
    "message": "",
    "current_version": "1.1.0",
    "previous_version": "1.0.0",
    "running": true,
    "desired_running": true,
    "cpu_percent": 12.3,
    "memory_mb": 256,
    "capabilities": [{
      "id": "traffic.event",
      "items": [
        {"item": "event.red_light", "enabled": true, "effective": true},
        {"item": "event.speeding", "enabled": false, "effective": false}
      ]
    }]
  }],
  "device_collection": {
    "status": "OK",
    "enabled": true,
    "installed": true,
    "version": "1.0.0",
    "running": true,
    "code": "OK",
    "message": "",
    "sampled_at": "2026-12-22T10:00:00Z",
    "errors": []
  },
  "device": [{
    "type": "camera",
    "ip": "192.168.1.10",
    "online": true,
    "last_seen_at": "2026-12-22T09:59:59Z",
    "channel": "/sensor/ipcamera/h264/192_168_1_10"
  }],
  "host_resources": {
    "cpu_percent": 31.2,
    "memory_percent": 48.5,
    "disk_path": "/xlog/log",
    "disk_percent": 52.1,
    "gpu_percent": null
  }
}
```

CLI 连接、Manager 可用性、容器状态和采集时效分别展示，异常定义见下节。快照过期时保留历史记录，但不继续显示为当前在线或生效。

### 6.5 首次接入与异常处理

#### 6.5.1 首次启动与监控 deb 安装

1. 按第 3.3 节打开或初始化任务库，先恢复未完成部署，再发现核心容器；无容器可接收首次部署，默认每 5 秒重查并监听 Docker 事件。
2. 核对镜像、挂载、数据盘及执行环境，按第 5.4 节核对旧命令和包状态，再登记首次业务期望。查询失败不清空原记录。
3. enabled=false 时显示采集已关闭；否则复用已完整安装的兼容监控，缺失时创建一次内部安装任务，从 Manager 自带 deb 安装，步骤与 Exec 均落库。
4. 安装成功后生成配置并启动，观察本次实例快照序号推进才确认就绪。持续正常的空设备列表表示未发现外设，不属于故障。
5. 安装失败后显式 monitor.install 修复，已安装但启动失败用 monitor.restart；周期检查不循环创建任务。普通接入的监控故障不阻断业务，镜像部署中的失败按第 5.5 节回退。

#### 6.5.2 状态与上报规则

management.status 表示执行条件：READY 可执行、WAITING 等待容器、RECOVERING 正在恢复、BLOCKED 存在阻断故障、MAINTENANCE 维护中。code/message 解释具体原因；主动停止部署用 READY / DEPLOYMENT_STOPPED，配套容器故障用 CONTAINER_UNAVAILABLE 并附名称。存在故障时优先显示故障，maintenance 保留实际开关值。device_collection 单独使用 OK、NOT_READY、STOPPED、STALE、DEGRADED 表示采集状态。

平台按下表的 code 展示原因，message 补充细节；container.status 保留 Docker 原始状态。业务包 status 使用 RUNNING、STOPPED、MISSING、UNKNOWN，正常运行或主动停止时 code=OK；无法查询时为 UNKNOWN，当前值为 null。首次等待监控快照时使用 NOT_READY / MONITOR_STARTING，超过 snapshot_timeout_sec 才报快照过期。容器异常时优先显示容器原因，包和外设当前状态标记不可用；恢复后按新采样结果更新。

Manager 经 CLI 上报检测时间、原因、已知容器 ID 和关联 request_id，日志保存退出码及详细输出。容器故障不等于 Manager 离线；CLI 连不上 Manager 时单独上报管理服务异常，重连后重新拉取快照和未完成请求。

查询成功且无业务包时返回 packages=[]；有原受管记录但实际缺失的包保留为 MISSING。查询失败时保留历史版本和 packages_sampled_at，将 running、effective、资源置为 null；无历史记录则 packages=null。外设无记录返回 device=[]，采集失效保留清单且 online=null。未发现容器且无历史记录时 container=null，否则保留历史标识、注明未发现，并清空当前资源值。

已接收任务遇到暂时阻塞时保留执行阶段，用 waiting_reason 说明原因，恢复后先核对原命令。新请求接收条件统一按第 4.1 节处理。

#### 6.5.3 场景处理

| 场景 | 检测与上报 | 操作处理与恢复条件 |
|---|---|---|
| CLI 离线或 Manager 不可连接 | 平台显示“MEC 离线”；CLI 在线但 Socket 不可访问时上报 `MANAGER_UNAVAILABLE` | 历史状态标记过期，重连后拉取完整快照并核对原请求 |
| 未发现核心容器 | WAITING / `CONTAINER_NOT_FOUND` | 任务库可用，接受首次部署或启动；包任务等待，周期发现容器 |
| Docker、标签、镜像或挂载异常 | BLOCKED，分别为 `DOCKER_UNAVAILABLE`、`CONTAINER_CONFLICT`、`CONTAINER_CHANGED`、`MOUNT_MISMATCH`，附具体位置 | 保留状态接口，暂停修改；连接恢复或厂商修正后重查，镜像及卷变化需确认兼容 |
| 容器未启动、暂停或重启中 | WAITING / `CONTAINER_STOPPED`、`CONTAINER_PAUSED`、`CONTAINER_RESTARTING` | 保留任务和期望值，通过平台 start/restart、厂商或 Docker 策略恢复后按第 5.4 节继续 |
| 容器异常退出 | WAITING / `CONTAINER_EXITED`；OOMKilled=true 时为 `CONTAINER_OOM`，附退出码和错误 | 有非零退出码或错误等证据时报告异常；原因不明时仅显示未启动，恢复后先核对中断任务 |
| 公共执行环境或数据库异常 | BLOCKED / `EXEC_ENV_INVALID`、`DATABASE_UNAVAILABLE` | 数据库异常不重建空库；执行环境异常暂停包修改，可通过明确的镜像部署修复，已有业务保持运行 |
| 无业务包、已纳管包缺失 | 查询成功且无受管记录时返回空列表，非故障；原受管包缺失为 MISSING / `PACKAGE_MISSING` | 无包允许初始化；缺失包保留原期望，等待安装或修复，不循环启动 |
| 业务包启动失败、退出或状态不明 | `PACKAGE_START_FAILED`、`PACKAGE_EXITED` 对应 STOPPED；`PACKAGE_STATE_UNKNOWN` 对应 UNKNOWN | 保留期望值，影响限定在对应包；通过已有启停或恢复操作处理，身份不明时禁止向 PGID 发信号 |
| 监控未安装、本地 deb 或安装异常 | NOT_READY / `MONITOR_NOT_INSTALLED`、`MONITOR_INSTALL_FAILED`，附缺失文件、架构、校验或安装原因 | Manager 从自带 deb 安装；原 Exec 结束后修复环境并显式 monitor.install 重试，不调用 bundle.recover，不影响业务包 |
| 监控启动失败、退出或身份不明 | NOT_READY / `MONITOR_START_FAILED`、`MONITOR_EXITED`、`MONITOR_PROCESS_UNKNOWN` | 保留安装结果，修复后 monitor.restart；身份不明先人工核对，不循环拉起 |
| 监控快照过期、采集异常或主动关闭 | STALE / `MONITOR_SNAPSHOT_STALE`、DEGRADED / `MONITOR_COLLECTION_ERROR`、STOPPED / `MONITOR_DISABLED` | 按第 6.2 节判断外设状态；关闭采集后重启仍保持关闭 |
| 镜像或部署脚本失败 | `IMAGE_PULL_FAILED`、`SCRIPT_FAILED`、`DEPLOYMENT_CHECK_FAILED`，附镜像或容器名称 | pull 失败保留旧业务；停止或启动后失败按第 5.5 节恢复，恢复失败阻断整套修改 |

表中 code 可用于快照及请求错误响应，接收条件统一按第 4.1 节；包错误只限制对应包，部署恢复失败限制整套部署。

#### 6.5.4 厂商调试

厂商调试前开启 maintenance，重载后确认 maintenance=true、已有修改及恢复命令均结束，再手工操作。维护期间保留现有进程、状态采集和日志清理，暂停后续修改及自动启动；原队列保留，仅允许登记现状的 deployment.adopt。

临时调试不改原期望；正式变更自启动要求使用 bundle.start/stop 或 deployment.start/stop。手工更换镜像、脚本或卷时先 adopt，再退出维护；Manager 随后核对任务并恢复期望。仅凭进程停止无法区分人为操作和崩溃，平台显示实际状态及已知原因。

#### 6.5.5 MEC 重启恢复

开机先挂载并核对数据盘，再由 systemd 启动 Docker、CLI、Manager，各容器按重启策略恢复。Manager 根据 boot_id 沿用原数据库，依次核对中断部署（第 5.5 节）、包任务及业务/监控恢复（第 5.4 节），期间上报 RECOVERING / BOOT_RECOVERING。本地镜像、脚本及监控 deb 齐备时无需联网。

unless-stopped 保留主动停容器的意图；包期望 false、监控关闭及维护模式也保持原值。数据库或未确认的镜像/挂载变化阻断恢复，单包及监控失败按上表分别处理。

### 6.6 日志滚存与空间清理

日志统一写入宿主机数据盘上的 `/xlog/log`，Manager 使用该目录所在文件系统的实际使用率判断，不能以日志目录大小代替磁盘占用。启动时核对数据盘挂载和日志目录，正常运行每 60 秒检查，维护模式下继续滚存清理。

| 项目 | 处理规则 |
|---|---|
| 写入与挂载 | Manager 及脚本使用 manager/，CLI 使用 cli/；全部容器共享宿主机 `/xlog/log`，厂商保证文件或程序子目录不冲突。stdout/stderr 追加写入映射路径，容器使用 `--log-driver=none` 避免重复落盘 |
| 文件滚存 | 默认单个活动日志达到 100 MiB 时滚存，每个日志源最多保留 5 份历史分段。Manager 自身关闭重开文件；外部程序固定日志采用 copytruncate，保持原 inode，允许复制截断窗口丢失少量记录。已有原生滚存的日志源只清历史分段，避免重复滚存 |
| 超过 80% | 日志所在磁盘使用率超过 80% 时立即优先删除最旧的已关闭日志/历史分段，每批删除后重新计算，不等待按份数淘汰。仍超限的活动文件执行滚存，新生成的已关闭分段纳入同一轮清理，降至 75% 以下或确实无可清日志时停止。空间不足无法复制时原位截断并记录原因，不能直接 unlink 正在写入的文件 |
| 清理边界 | 仅操作 `/xlog/log` 下已确认用途的普通日志文件，不跟随软链接或越过嵌套挂载；包、配置、数据库、镜像和业务数据不属于清理对象。Manager/CLI/airospkg 的日志按固定路径识别，其他日志由厂商提供文件范围及滚存规则；旧部署日志继续保留在清理范围内 |
| 失败上报 | 挂载异常用 `LOG_STORAGE_INVALID`，清理失败用 `LOG_CLEANUP_FAILED`，清理后仍超过 80% 用 `LOG_DISK_PRESSURE`；经 CLI 上报并保留下次重试，不得扩大删除范围。Manager 无法启动时由仍在线的 CLI 报管理服务异常；CLI 也未就绪时，平台按既有心跳显示离线 |

Manager 对宿主机 `/xlog/log` 统一扫描，同一文件只处理一次，按进程打开情况区分活动文件与历史分段。原生滚存程序须保证历史分段可识别且已关闭，不另设竞争的清理任务。上述异常进入现有 management 的 code/message；日志存储异常阻止新部署和包自动启动，清理失败或空间压力保持当前业务并告警，恢复后清除已解除原因。

## 7. 平台数据与页面交互

### 7.1 数据关系

| 对象 | 主要字段 |
|---|---|
| Artifact | id、name、version、arch、target_environment、sha256、storage_key、category、manifest、status |
| ImageRelease | 厂商、发布名称/版本、架构、镜像 key/地址/tag/digest 列表、start.sh/end.sh 文件及摘要、发布状态 |
| ManagerRelease | 版本、系统/架构要求、CLI/本地接口及数据库兼容范围、deb 文件与摘要、发布状态 |
| CapabilityDefinition | 标准 id、中文名称、能力定义、启用/废弃状态、变更记录 |
| ItemDefinition | 标准 id、所属 capability_id、中文名称、能力定义、启用/废弃状态、变更记录 |
| Deployment | MEC、当前/上一 ImageRelease、部署 ID、容器清单、核心卷、期望启停状态及最近任务 |
| MEC | id、name、target_environment、CLI/Manager 状态及 Manager 实际版本、容器/镜像标识、卷名称、最新快照 |
| Task | id、MEC、bundle、ImageRelease 或 ManagerRelease、操作类型、总体状态、时间 |
| Operation | request_id、task_id、action、目标参数、当前阶段、容器 ID、结果、恢复情况、错误、时间 |

认证、文件存储和操作权限使用平台现有服务，端侧由 CLI 对接。一次任务对应一个 MEC 的一个 bundle 操作、一套多镜像部署或一次 Manager 升级；多 MEC 拆分执行。提交 Manager 的任务由 CLI 维护 task_id/request_id 映射，Manager 升级按 task_id 关联 CLI 的独立执行记录。镜像内容保存在镜像仓库，平台保存发布信息和脚本；实际部署、包版本及运行状态以 Manager 快照为准。

镜像标识与 bundle 版本分别保存。厂商镜像预置的包也通过 airospkg 查询纳管；后续 OTA 改变实际 bundle 版本，镜像标识保持原值。平台展示“当前镜像 + 实际包清单”，以端侧完整快照核对包版本，CLI 重连和更新完成时刷新。

镜像更新预览展示镜像/脚本变化、当前包清单及“使用新 package 卷”提示。发布者须确认新镜像包含所需业务，单独安装的 bundle 不自动迁移。平台保存厂商脚本，Manager 按发布清单检查执行结果。

### 7.2 仓库能力、当前能力和更新预览

| 视图 | 计算方式 |
|---|---|
| 仓库能力 | 展示上传 bundle 的 manifest 中声明的 capability 和 item |
| MEC 已部署能力 | 展示 MEC 当前安装版本的能力，附包运行状态和 item.enabled |
| MEC 当前运行能力 | 只统计正在运行的包；有 item 时展示各项 effective，全部关闭时标记“已停用” |
| 更新后预期能力 | 按目标版本的能力列表预览；同名 item 保持现有开关，新增项默认关闭，删除项单独标记 |

能力详情需显示由哪个包、哪个版本提供。同一 capability ID 出现在多个包中时，分别显示各包，不自动停用其中任何一个。未声明 item 的能力随所属包一起启停。更新预览展示能力和开关变化，但不会修改 MEC 当前状态。

平台按标准字典显示能力和事件项的中文名称、定义，并关联提供方、包及版本；manifest、开关请求和快照只传标准 ID。厂商预装包的 manifest 在接入前完成字典校验，平台首次收到及后续每次更新包能力快照时重新检查。发现未知 ID、归属错误或重复声明时保留原始上报，标明能力声明不合规并禁用对应开关，不自动登记字典、不把该项统计为标准能力，也不停止正在运行的包。厂商修正并重新接入后恢复标准展示与控制。废弃项仍可查询和控制已部署包，只禁止新发布引用。

更新预览同时展示当前/目标包版本、目标环境、能力及 item 开关变化。设备环境信息由 CLI 对接，下发前由 CLI 完成目标环境匹配；匹配失败时将具体原因返回平台，供发布者选择匹配制品。

### 7.3 页面

| 页面/区域 | 数据与操作 |
|---|---|
| 包仓库列表 | 包名、版本、架构、目标环境、分类、能力标签、发布状态；上传和筛选 bundle |
| 标准能力字典 | 维护 capability/item 的 ID、中文名称、定义、归属及启用/废弃状态，保留变更记录；厂商查询标准项及提交新增能力定义 |
| 包详情 | 文件摘要、manifest、capability/item、通道、目标环境和使用该版本的 MEC |
| 镜像发布 | 厂商填报多镜像地址及 tag，上传 start.sh/end.sh，保存不可变版本并发布；展示解析后的 digest |
| MEC 详情·部署 | 当前/上一发布、核心及配套容器、各镜像与健康/资源；登记现有部署、镜像 OTA、整套启停、重启及回滚 |
| MEC 详情·总览 | CLI/Manager、Manager 实际版本、重启恢复阶段、容器及采集状态，按第 6.5.3 节显示异常；当前镜像、挂载、资源和采样时间，显示日志所在磁盘使用率及第 6.6 节的清理异常 |
| MEC 详情·运行包 | 当前/上一版本、运行状态及异常码、CPU/内存、capability/item；明确区分包不存在、启动失败与状态未知，提供启停、重启、回滚、事件开关 |
| MEC 详情·外设 | 监控 deb 版本、安装/进程状态及错误、快照时效、设备类型/IP/数据在线状态、最后数据时间和 channel；按类型和状态筛选 |
| 下发任务 | 选择 MEC → 选择 bundle 或镜像发布 → 预览变化 → 下发；bundle 保留更新后启停选择，镜像发布显示全部镜像和脚本 |
| Manager 版本与升级 | 发布 Manager deb，选择匹配的 MEC 下发升级；展示当前/目标版本、执行阶段及恢复结果，升级由 CLI 按第 2.6 节执行 |
| 操作记录 | 下载进度、排队原因、执行阶段、实际结果和恢复结果；待恢复任务可查看错误并重试恢复 |

事件开关旁分别显示“配置开启/关闭”和“生效/未生效”，对应 enabled 和 effective，并显示所属包运行状态。这里的生效按 airospkg 规则定义，详情中说明其表示进程组运行且配置开启。提交后显示“处理中”，收到结果和最新快照后更新页面，失败展示原因。

MEC 离线时任务显示“待下发”，文件 URL 在 CLI 准备下载时生成。Manager 已接收任务以持久化记录为准，重连后按原 request_id 查询。NEEDS_RECOVERY 显示“待恢复”，包任务提供 bundle.recover、仅限制该包；部署任务提供 deployment.recover，在恢复前禁用整套修改。

### 7.4 平台接口

| 方法 | 路径 | 内容 |
|---|---|---|
| POST / GET | `/api/v1/artifacts` | 上传/检索 bundle |
| POST / GET | `/api/v1/capabilities`、`/api/v1/capability-items` | 有维护权限的人员登记标准分组及事件项；查询标准字典 |
| PUT | `/api/v1/capabilities/{id}`、`/api/v1/capability-items/{id}` | 更新中文名称、说明及启用/废弃状态；已登记 ID、业务含义和归属不可更换 |
| GET | `/api/v1/artifacts/{id}` | 制品元数据、能力及使用情况 |
| POST | `/api/v1/artifacts/{id}/publish` | 校验后允许下发 |
| POST / GET | `/api/v1/image-releases` | 登记/检索多镜像列表及上传的脚本文件 |
| GET / POST | `/api/v1/image-releases/{id}`、`/api/v1/image-releases/{id}/publish` | 查询发布内容 / 固定 digest 与脚本摘要后发布 |
| POST / GET | `/api/v1/manager-releases` | 登记/查询 Manager deb、版本及兼容信息 |
| GET / POST | `/api/v1/manager-releases/{id}`、`/api/v1/manager-releases/{id}/publish` | 查询 Manager 发布内容 / 校验文件及回退兼容性后发布 |
| GET | `/api/v1/mecs/{id}/snapshot` | 容器、镜像标识、卷、包、能力、外设和资源快照 |
| POST | `/api/v1/tasks` | 创建单 MEC 的 bundle、deployment.deploy 或 manager.upgrade 任务；多 MEC 按设备拆分 |
| POST | `/api/v1/mecs/{id}/deployment/actions` | adopt、start、stop、restart、rollback |
| POST | `/api/v1/mecs/{id}/packages/{name}/actions` | 启停、重启、回滚 |
| PUT | `/api/v1/mecs/{id}/packages/{name}/items` | 批量更新事件开关 |
| GET | `/api/v1/tasks/{id}` | 总体进度及各操作结果 |
| POST | `/api/v1/tasks/{id}/recover` | 按原任务类型生成 bundle.recover 或 deployment.recover |

浏览器访问平台接口，平台检查 MEC 或项目权限；字典维护与软件发布分别限制维护、发布权限。CLI 验证业务指令和环境，下载脚本及业务包后交给 Manager，Manager 拉取镜像并执行；manager.upgrade 由 CLI 按第 2.6 节独立执行。升级期间平台暂停对该 MEC 下发其他修改。Manager 升级恢复由 CLI 原任务处理，`/tasks/{id}/recover` 仍只用于表中已有的 bundle 和 deployment 恢复。双方以 task_id/request_id 关联业务日志，Manager 升级使用 task_id，分别写入 `/xlog/log/cli/` 和 `/xlog/log/manager/`，凭据及敏感 URL 脱敏。

## 8. 厂商接入准备

厂商交付镜像和 start.sh/end.sh，Manager 在宿主机执行脚本，管理整套容器。唯一带 `airos.managed=true` 标签的核心容器运行 airospkg 和外设监控。镜像 OTA 替换整套容器环境，bundle OTA 只更新核心容器内的业务包。厂商手工部署使用同一套脚本和参数，具体准备要求如下。

### 8.1 准备交付物

| 内容 | 厂商需要准备 |
|---|---|
| 镜像发布信息 | 发布名称、版本、CPU 架构；每个镜像的唯一 key、仓库地址和 tag，注明哪个是核心镜像。key 使用小写字母、数字和下划线，例如 core、cache |
| 镜像与仓库访问 | 将全部镜像推送到 MEC 可访问的仓库；私有仓库的访问授权通过平台/CLI 配置，脚本不保存密码 |
| start.sh、end.sh | 一套完整部署的启动、停止脚本，包含厂商所需的网络、端口、设备映射、环境变量和依赖顺序，遵守下节约定 |
| 核心镜像环境 | airospkg、Python 3、CyberRT Python 接口及所需 Protobuf 运行库，业务所需 SDK、共享库；监控 deb 由 Manager 安装包自带，厂商无需单独准备 |
| 宿主机管理组件 | 使用平台交付的 CLI、Manager deb 和匹配的离线依赖；提供设备架构、系统版本和厂商配置，按第 2.5 节首次安装 |
| 业务 bundle（按需） | 需要独立更新的业务包，包含 airos.manifest.yaml 和 run.sh；仅随镜像交付的预置包也应采用 airospkg 可识别的目录结构 |
| 镜像差异配置（按需） | 非标准程序路径、执行用户或环境变量，特殊外设通道规则；同款镜像提供一份 manager.yaml 覆盖项，标准环境无需修改默认配置 |
| 日志接入 | 准备数据盘挂载，修改全部容器的日志 bind 挂载及程序输出路径；确认日志文件写入方式、原生滚存行为及目录权限，遵守第 8.6 节 |

镜像列表、脚本和版本一起发布，修改后提交新版本。平台固定镜像 digest 和脚本摘要，后续部署及回滚使用这一组内容。厂商须确认新镜像包含所需业务：镜像 OTA 使用新 package 卷，之前单独安装或升级的 bundle 不会自动复制进新镜像。

### 8.2 修改部署脚本及挂载

脚本在 MEC 宿主机通过 `/bin/bash` 调用 Docker CLI，工作目录为脚本目录。Manager 提供以下变量，厂商手工执行时须自行设置：

| 变量 | 用途 |
|---|---|
| `AIROS_IMAGE_<大写KEY>` | 对应镜像的完整仓库地址@digest，例如 AIROS_IMAGE_CORE、AIROS_IMAGE_CACHE；脚本使用此值，不写死 tag |
| `AIROS_DEPLOYMENT_ID` | 整套部署的标识，加入全部容器的 airos.deployment 标签 |
| `AIROS_CONTAINER_PREFIX` | 容器名前缀，每个镜像对应容器命名为 `<前缀>-<key>` |
| `AIROS_PACKAGE_VOLUME` | 核心容器业务包命名卷 |
| `AIROS_STATE_VOLUME` | 核心容器配置及监控数据命名卷 |

以下以核心镜像 key=core、容器内日志目录 `/var/log/vendor` 为例，厂商可改路径并填写相同的 container.log_dir。标签、两个命名卷及日志 bind 为接入要求。配套容器也共享宿主机 `/xlog/log`，不加 airos.managed 标签；完整脚本创建前检查已有容器。

```bash
container_log_dir=/var/log/vendor
docker run -d --name "${AIROS_CONTAINER_PREFIX}-core" \
  --label "airos.deployment=${AIROS_DEPLOYMENT_ID}" \
  --label airos.managed=true --restart unless-stopped --log-driver=none \
  --mount "type=volume,source=${AIROS_PACKAGE_VOLUME},target=/home/airos/os/package" \
  --mount "type=volume,source=${AIROS_STATE_VOLUME},target=/var/lib/airos" \
  --mount "type=bind,source=/xlog/log,target=${container_log_dir}" \
  "${AIROS_IMAGE_CORE}"
```

| 脚本 | 必须满足的行为 |
|---|---|
| start.sh | 按依赖顺序启动全部声明容器；先检查同名容器，配置一致时复用或启动，冲突时报错。返回前完成设备、网络就绪检查，全部容器处于 running，有 HEALTHCHECK 时为 healthy |
| end.sh | 按逆序停止并删除本部署容器，容器已不存在视为完成；通过名称和部署标签限定对象，保留镜像及全部持久化卷 |
| 两个脚本共同要求 | 操作完成后返回退出码，失败返回非零；重复执行不产生重复容器、不破坏已有数据，脚本不在后台继续创建或删除容器 |

核心容器的 package/state 使用普通命名卷，保留首次复制镜像目录内容的默认行为；日志使用宿主机数据盘目录的 bind mount。普通重建复用原挂载，镜像 OTA 的新包与状态卷由 Manager 传入，日志目录沿用。已有历史数据由厂商在停服窗口迁移；配套组件的其他数据卷由脚本保留，并验证回滚兼容性。日志要求见本章最后一节。

### 8.3 确认核心镜像和业务包

| 检查项 | 厂商配合内容 |
|---|---|
| 非交互执行 | 保证 Docker Exec 可执行 airospkg 和 Python；镜像 ENV 提供基础环境，入口脚本临时 export 的变量通过 manager.yaml 的 container.env 补齐 |
| 执行账户与权限 | 默认沿用容器用户，确保可读写包、状态及日志目录；需要覆盖时提供 container.exec_user。提供 dpkg，允许 Manager 以 UID 0 安装固定监控 deb；安装生成的配置、进程记录和日志目录仍须允许运行账户读写 |
| 预置包和启动归属 | 预置包位于 `/home/airos/os/package`，current/previous 指向卷内版本；移除 ENTRYPOINT 中重复的业务包自启动，由 Manager 统一启停 |
| bundle 内容与进程 | 一个 tar.gz 对应一个独立运行包，具备 manifest 和 run.sh；run.sh 准备业务环境、等待子进程并负责退出清理，子进程保留在 airospkg 创建的进程组内 |
| 标准能力声明 | 从平台字典选择 capability/item，事件使用 `traffic.event`、`event.red_light` 等标准 ID；预置包也提交 manifest 校验。新增能力先登记，不能自造 ID、中文别名或借用含义不同的标准项 |
| 事件开关（使用时） | manifest 的 capabilities 中声明已通过标准校验的 items；程序按 AIROS_PACKAGE_NAME 读取 `/var/lib/airos/state.yaml` 的 `packages.<包名>.items.<事件ID>.enabled`，为 false 或缺省时关闭对应事件。未声明 item 的包只做整体启停 |

同名包变更内容后提高版本号；厂商在目标镜像中验证依赖和启动结果。业务日志路径由厂商决定，须映射到宿主机数据盘上的 `/xlog/log`。首次接入按现有包实际运行状态初始化期望状态，预置但未启动的包需通过已有启动操作启用，之后 MEC 重启按保存的期望恢复。

### 8.4 配合外设监控和环境配置

监控 deb 随 Manager 安装包交付，由 Manager 在核心容器就绪后本地安装，重建后离线补装。厂商验证 Python、CyberRT、消息解析及权限，无需交付监控程序或容器内管理服务。

外设接入程序须在消息中填写实际来源 IP，监控据此自动发现设备，无需逐台配置 IP 清单：

| 外设 | 消息及需配合的字段 |
|---|---|
| 相机 | adu.common.sensor.CompressedImage，增加可选 device_ip；使用 Image 时同样扩展，默认通道前缀 `/sensor/ipcamera/h264/` |
| 信号机 | os.v2x.device.TrafficLightBaseData，增加可选 device_ip，默认通道 `/airos/device/traffic_light/data` |
| 毫米波雷达 | os.v2x.device.RadarObstacles，填写已有 header.device_ip，默认通道 `/airos/device/radar_out` |
| 激光雷达 | os.v2x.device.PointCloud，在 LidarHeader 增加可选 device_ip；提供实际通道名，标准通道仍待接入规范确认 |

新增 proto 字段与协议维护方确认未占用编号，保留已有字段兼容；相机动态通道发现能力随镜像验证。特殊通道通过 device_monitor.channels 按类型覆盖，提供 name 或 prefix、消息类型 message 和 IP 字段路径 ip_field。

标准配置通常无需修改。存在镜像差异时，将覆盖项交付到宿主机 `/etc/airos/manager.yaml`，例如：

```yaml
container:
  airospkg_path: /opt/vendor/bin/airospkg
  log_dir: /var/log/vendor
  env:
    LD_LIBRARY_PATH: /opt/vendor/lib:/usr/local/lib
    PYTHONPATH: /opt/vendor/python
```

环境变量填写镜像实际完整值，PATH 等不会自动展开 `$PATH`。设备身份和认证由 CLI 维护，厂商只提供业务环境差异。

### 8.5 自行部署与后续调试

宿主机安装 Docker Engine、Docker CLI 和 systemd，配置 Docker、CLI、Manager 开机自启，先满足第 8.6 节的数据盘挂载依赖。镜像仓库、设备权限及网络满足脚本要求。容器建议使用 unless-stopped，随开机恢复运行，保留主动停止状态。

首次全量安装按第 2.5 节使用交付清单、离线安装包、镜像及脚本执行。厂商先完成数据盘、目录权限和核心容器准备，设备身份与认证由 CLI 配置；安装结束后确认 Manager 版本、包清单及监控状态已上报。CLI 具备调用固定宿主机更新程序的授权，Manager deb 保留现场配置和管理数据，宿主机升级不重建厂商容器。

厂商自行部署后，Manager 检查核心容器标签、挂载和环境，通过后即可管理 bundle 和监控。平台首次替换容器前，厂商提交匹配的镜像发布、实际 deployment_id 和 container_prefix，通过“登记现有部署”保存恢复资料，登记不重建容器。

手工调试前设置 maintenance=true，向 Manager 发送 SIGHUP 或重启服务，确认维护生效且已有命令全部结束。镜像、脚本或卷有变更时，在维护期间重新登记，之后再退出维护。正式改变业务自启动要求使用平台包启停；关闭采集设置 device_monitor.enabled=false。

### 8.6 必须落实的日志要求

核心及配套容器的全部日志必须落在宿主机数据盘上的 `/xlog/log`，由 Manager 滚存清理；容器内路径由厂商决定，不得将持续日志留在容器可写层。

| 准备/修改项 | 厂商必须落实 |
|---|---|
| 数据盘与开机挂载 | `/xlog/log` 必须实际位于设备的数据盘，可将数据盘挂载到 `/xlog` 或直接挂到 `/xlog/log`。配置持久挂载，为 Docker、CLI、Manager 及其他日志服务增加挂载依赖和来源检查，先挂盘再自动恢复容器；不能因目录存在就认为盘已挂载，更不能回落根盘写入 |
| 容器映射 | 所有容器共用宿主机 `/xlog/log`，bind 到厂商指定的容器内日志路径。保证日志名称或程序子目录不冲突，不写入保留的 manager/、cli/；运行账户和 Manager 均有相应权限 |
| 全部日志出口 | 业务、监控、第三方库、入口脚本及 run.sh 的日志和 stdout/stderr 均写入已映射的日志路径。厂商可保留 `/var/log` 等原路径，直接增加相应 bind；Manager 只约束宿主机落盘位置和可清理性，不强制修改容器内路径，package/state 卷及容器可写层不得存放持续日志 |
| stdout/stderr | 所有厂商容器设置 `--log-driver=none`，同时在程序/入口中将输出追加重定向到映射目录内的文件，禁止只关 Docker 记录却不保存标准输出。此时 docker logs 不提供日志，排查通过映射文件进行 |
| 便于滚存 | 日志目录只存日志，业务数据另存。普通文件采用追加写入，支持 Manager 对超限文件 copytruncate；原生滚存程序须明确活动文件及已关闭分段，供 Manager 清理。不要另装一套定时清理任务与 Manager 竞争 |
| 厂商自行运维 | 自行运行 start.sh 同样遵守挂载、输出及权限要求。更换镜像、重建或回滚不删除日志目录，容器启动前核对数据盘仍已挂载 |

例如宿主机 `/xlog/log` 绑定到容器 `/var/log/vendor`，配置 `container.log_dir: /var/log/vendor`，包日志实际位于宿主机 `/xlog/log/airos/<包名>/`。Manager 和部署脚本放在 `/xlog/log/manager/`，CLI 放在 `/xlog/log/cli/`，全部由 Manager 统一滚存清理。

Manager 默认每 60 秒检查，单文件 100 MiB 滚存、每个日志源保留至多 5 份历史；日志所在磁盘使用率超过 80% 后，优先清理最旧的已关闭日志，降至 75% 以下或无可清日志时停止并报告结果。清理范围及活动文件处理见第 6.6 节，厂商不另设竞争的清理任务。
