# 快速开始

一个 Ubuntu 22.04，一条命令获得完整开发环境。开发机与目标设备使用同一套 SDK 与编译规则，同架构下本机产物可直接在设备运行。

## 1. 配置软件源

```bash
sudo install -d -m 0755 /etc/apt/keyrings

sudo curl -fsSL https://airos-pkg.bj.bcebos.com/airos/keys/airos.gpg \
  -o /etc/apt/keyrings/airos.gpg

echo 'deb [signed-by=/etc/apt/keyrings/airos.gpg] https://airos-pkg.bj.bcebos.com/airos/core jammy main' \
  | sudo tee /etc/apt/sources.list.d/airos.list

sudo apt-get update
```

## 2. 安装工具链

```bash
sudo apt-get install -y airospkg
```

安装完成后重新打开一个终端，环境脚本随新终端自动加载；已打开的终端可直接 source `/etc/profile.d` 下的环境脚本。

## 3. 建包、编译、运行

```bash
mkdir ws && cd ws
airospkg create package demo-comp        # 生成一个组件包模板
sudo airospkg deps install               # 安装清单声明的外部依赖
airospkg build                           # 编译并安装到 install/demo-comp
source install/setup.bash                # 让当前终端找到编译结果
mainboard -d demo_comp.dag               # 运行
```

## 4. 交付

| 命令 | 产物 | 用途 |
|---|---|---|
| `airospkg release` | 每个包一个 deb | 可被其他包依赖的库，装入系统由 apt 管理 |
| `airospkg bundle` | 一个 tar.gz | 可运行的智路包，解压即用或部署后统一启停 |

两种方式都需要先 `build`。

## 下一步

- 包清单、依赖类型与命令全集：[包管理工具](/guide/package)
- 包的形态、交付约定与强制适配范围：[技术规范](/guide/spec)
- 存量工程只替换 CyberRT：[项目迁移](/guide/migration)
