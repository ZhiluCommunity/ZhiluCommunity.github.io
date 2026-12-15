# airospkg 使用文档

airospkg 是 AIROS 的包构建工具：用 `airospkg.xml` 描述一个包和它的依赖，用 CMake 编译，
再打成 deb，或者打成解压就能运行的 tar 包（bundle）；bundle 还能在目标机器上用 airospkg 部署、
启动、查看状态和回滚。本文适用于 Ubuntu 22.04 和 airospkg 1.0.0。

## 1. 快速开始

### 安装

推荐从线上 apt 源安装，apt 会自动处理依赖，升级也走 apt：

```bash
sudo install -d -m 0755 /etc/apt/keyrings

sudo apt-get update
sudo apt-get install -y curl ca-certificates
sudo curl -fsSL https://airos-pkg.bj.bcebos.com/airos/keys/airos.gpg \
  -o /etc/apt/keyrings/airos.gpg

echo 'deb [signed-by=/etc/apt/keyrings/airos.gpg] https://airos-pkg.bj.bcebos.com/airos/core jammy main' \
  | sudo tee /etc/apt/sources.list.d/airos.list

sudo apt-get update
sudo apt-get install -y airospkg
```
安装完成之后，重新打开一个终端，可以使用airospkg -h 查看帮助。

### 第一个包

在一个空目录里：

```bash
mkdir ws && cd ws
airospkg create package demo-comp              # 生成一个 cyber 组件包
sudo airospkg deps install                     # 安装它声明的外部依赖，已装的会跳过
airospkg build                                 # 编译，装到 install/demo-comp
source install/setup.bash                      # 让当前终端找到编译结果
mainboard -d demo_comp.dag                     # 运行
```

做完之后有两种交付方式：

| 命令 | 产物 | 适合 |
|---|---|---|
| `airospkg release` | 每个包一个 deb，在 `./release` | 装进系统，由 apt 管理依赖和卸载 |
| `airospkg bundle` | 一个 tar.gz，在 `./bundle` | 目标机器解压就能运行，不装进系统；或者用 `airospkg install` 部署，可以装多个版本、回滚、查看运行状态 |

两种方式都要先 `build`，具体用法见第 3 节的 `release` 和 `bundle`。


## 2. 基本概念

- **工作区就是当前目录。** `build`、`release`、`deps install` 都在当前目录下找 `airospkg.xml`；
  `-p` 指定的包路径必须在当前目录里，而且是相对路径。
- **一个包一个目录**，目录里有 `airospkg.xml` 和 `CMakeLists.txt`。
  扫描遇到 `airospkg.xml` 就不再往下找，所以一个包的目录里不能再嵌套别的包。
- **包名唯一。** `airospkg.xml` 的 `<name>` 必须和 `CMakeLists.txt` 里的 `project()` 一致，
  工作区内的包名不能重复。
- **构建产物**有两处：`<包>/build/`（CMake 的构建目录）和 `<工作区>/install/<包名>/`
  （安装前缀，所有包放在工作区的 `install/` 下）。

## 3. 命令

开发机上的命令：

| 命令 | 作用 | 需要 root |
|---|---|---|
| `airospkg create package` | 生成包的模板 | 否 |
| `airospkg deps install` | 安装 `airospkg.xml` 声明的外部依赖 | 是（没有要装的或 `--dry-run` 时不需要） |
| `airospkg build` | 用 CMake 编译并安装到 `install/<包名>` | 否 |
| `airospkg release` | 把 `install/<包名>` 打成 deb | 否 |
| `airospkg bundle` | 把安装产物打成解压即用的 tar.gz | 否 |
| `airospkg list` | 列出已部署的包（`--workspace`：工作区里的源码包） | 否 |
| `airospkg graph` | 显示包的依赖图 | 否 |
| `airospkg info` | 列出一个包的依赖，不编译 | 否 |
| `airospkg clean` | 删除 `build` 产生的 `build/` 和 `install/` | 否 |

目标机器上管理 bundle 的命令（见下面的"部署到设备"）：

| 命令 | 作用 | 需要 root |
|---|---|---|
| `airospkg install <tar.gz>` | 部署一个 bundle，并把它设为当前版本；正在运行的话重启 | 写部署目录和日志目录的权限 |
| `airospkg run <包>` | 启动已部署包的当前版本 | 否 |
| `airospkg stop <包>` | 停止 `run` 启动的进程组 | 否 |
| `airospkg status [<包>]` | 显示进程、通道、能力和开关项的状态 | 否 |
| `airospkg rollback <包>` | 切回上一个版本（或指定版本）并重启 | 否 |
| `airospkg versions <包>` | 列出一个包已部署的全部版本 | 否 |
| `airospkg describe <包>[@版本]` | 打印一个已部署版本的 manifest | 否 |
| `airospkg list` | 列出已部署的包及其当前版本 | 否 |

### 选择包（build / list / graph 通用）

不加选项就是工作区里的全部包。只要其中几个，用 `-p`：

```bash
airospkg build -p modules/demo-comp              # 只编这个包，加上它在工作区内依赖的包
airospkg build -p modules/a modules/b            # 可以给多个
airospkg build -p modules                        # 给目录，就包括它下面所有的包
```

`-p <目录>` 给的是包的目录路径，相对工作区。`build -p` 会同时选中这些包在工作区内依赖的包，所以依赖不用另外列。

不想写路径时，也可以按包名选（不能和 `-p` 同时用）：

| 选项 | 含义 |
| --- | --- |
| `--packages-select 名字...` | 只选这些包 |
| `--packages-up-to 名字...` | 这些包和它们依赖的所有包 |
| `--packages-above 名字...` | 这些包和依赖它们的所有包 |
| `--packages-skip 名字...` | 把这些包去掉 |

前三个可以一起用，结果取并集；名字不在工作区里会报错。
`build` 只处理选中的包：没选中的依赖必须已经构建过（`install/` 里有），
否则编译会找不到它的头文件。

```bash
airospkg build --packages-up-to perception-camera       # 它和它依赖的包，按依赖顺序
airospkg build --packages-above core-util               # core-util 改了以后重编它和依赖它的包
```

### create package

```bash
airospkg create package airos-demo
airospkg create package demo-talker --type executable --language cpp
airospkg create package demo-comp --type component --language cpp --path modules
```

- `--type`：`component`（默认，cyber 组件，由 mainboard 加载）或 `executable`（自带 `main()`）。
- `--language`：`cpp`（默认）或 `python`。
- `--path`：包所在的父目录（默认当前目录）。
- 生成的文件：`airospkg.xml`、`CMakeLists.txt`、`proto/`、`src/`、`run.sh`；component 另有 `dag/`、`launch/`、`conf/`。
- `run.sh` 随包安装，是包的启动脚本：component 的启动 `mainboard -d <目标名>.dag -p <目标名>`，
  executable 的启动 `bin/<目标名>`，python 的启动节点脚本。它会自己找并 `source` 同目录（或工作区
  `install/`）的 `setup.bash`，所以不用先手动 `source`。启动命令写在 `run.sh` 里，按需修改；
  `bundle` 和 `airospkg install`/`run` 用的就是这个脚本（要求见"部署到设备"）。
- `create` 不会覆盖已有文件，旧版本生成的包要删掉重新生成，才会用上新的模板。
- 没有库（`.so`）的模板，库类的包要自己写，见第 6 节。

**怎么运行生成的包**

- component：`dag/`、`launch/`、`conf/` 随包安装。dag 里的库和配置只写文件名
  （`libdemo_comp.so`、`demo_comp.pb.txt`），cyber 按 `APOLLO_LIB_PATH`、`APOLLO_DAG_PATH`、
  `APOLLO_CONF_PATH`、`APOLLO_FLAG_PATH` 查找，所以在任意目录都能运行。
  - 工作区里：`source install/setup.bash` 后 `mainboard -d demo_comp.dag`。
  - 装了 deb：直接 `mainboard -d demo_comp.dag`，前提是终端读过 `/etc/profile.d/airos-env.sh`
    （见第 1 节开头的提示）。
- executable：装好后直接敲程序名，比如 `demo_talker`。两个包有同名文件时，后装的不会覆盖先装的，并给出提示。
- python 包（`--type executable --language python`）：启动脚本装成 `bin/<目标名>`，节点脚本在
  `share/<目标名>/`。deb 装好后直接敲 `<目标名>`（如 `ex_py`）就能运行，`run.sh` 启动的也是它。

装了 deb 之后文件在哪里：包的 `bin/ dag/ conf/ launch/` 里的文件被链接到
`/opt/airos/bin`、`/opt/airos/dag`、`/opt/airos/conf`、`/opt/airos/launch`；
库只通过 `/opt/airos/lib/<包名>` 指向该包的 `latest/lib`，不在 `/opt/airos/lib` 根目录平铺。
`/etc/profile.d/airos-env.sh` 把这些目录加入 `PATH` 和 `APOLLO_*_PATH`，`/etc/bash.bashrc` 里的
`# >>> airos env >>>` 一段让新开的交互终端自动加载它。新增包后，已打开的终端执行
`source /etc/profile.d/airos-env.sh` 刷新；`bash -c` 这种非交互 shell 不读 bashrc，需要自己 source。

### deps install

```bash
airospkg deps install --dry-run            # 只列出要装什么，不需要 root
sudo airospkg deps install [-p 包路径...]
```

做的事：配置 `apt_source`、写 `apt_pin`、安装 apt 包、下载解压 `archive` 工具；然后把依赖的库目录写进
`/etc/ld.so.conf.d/airos-deps.conf`（合并写入，不丢以前的）并运行 `ldconfig`，把可执行文件目录、
Python 模块目录和 `CYBER_PATH` 写进 `/etc/profile.d/airos-deps.sh`。已满足的依赖不会重复安装。

- `-p` 只处理这些包（和它们在工作区内依赖的包）的依赖，路径相对工作区。
- `apt_pin` 写进 `/etc/apt/preferences.d/airospkg.pref`，写法见第 4 节。已装的、不在钉住版本系列里的包
  （如 `airos-*` 钉在 `10.0.0` 却装了 `11.0.0`）会被降回仓库里有的匹配版本，日志是
  `Moving packages into the pinned version series: ...`；仓库里没有匹配版本时只给警告。
- 装了 airos-cyber（`/airos/cyber/conf` 存在）时，还会生成 `/airos/cyber/setup.bash`，在 `airos-deps.sh`
  里 source 它，给出默认的 `CYBER_DOMAIN_ID=80`、`CYBER_IP=127.0.0.1`；终端里已经设置的值优先。

### build

```bash
airospkg build                       # 编译工作区里所有包，按包间依赖排序
airospkg build -p modules/demo-comp  # 只编这个包和它在工作区内依赖的包
airospkg build -D CMAKE_BUILD_TYPE=Release -j 8
```

选项：`-p` 限定包；`-D KEY=VALUE` 传给 cmake（可重复）；`-a` 传其他 cmake 参数；`-j` 并行数；
`--no-deps-check` 跳过外部依赖检查。外部依赖没装会报错并提示先运行 `deps install`。
另外还支持上面的按名字选包选项。

每次 `build` 都会对每个包依次做 CMake 配置、编译、安装。`CMakeLists.txt` 由你维护，`build`
不会根据 `airospkg.xml` 重新生成它。`<包>/build/` 里的缓存会保留，所以源文件没改时，
编译这一步很快就结束，只重编改过的部分。

编译完成后，每个包装到 `<工作区>/install/<包名>/`，并生成 `install/setup.bash` 和
`install/local_setup.bash`（一个工作区是一层）：

```bash
source install/setup.bash       # 先加载编译时已加载的各层（underlay），再加载本层
./install/demo/bin/demo
```

`local_setup.bash` 只加载本层；`setup.bash` 先按记录的顺序加载 underlay，再加载本层。
加载一层，就是把它每个包的前缀插到 `AIROS_PREFIX_PATH`、`CMAKE_PREFIX_PATH` 的最前面，
并把 `<前缀>/lib`、`<前缀>/bin`、`<前缀>/python`（存在时）分别插到 `LD_LIBRARY_PATH`、`PATH`、
`PYTHONPATH`。重复 `source` 不会重复加路径。脚本里不写本工作区的绝对路径，工作区挪位置、
挂载到别处都能用。

编译时工作区里的包总是优先于 `/opt/airos/packages` 里 apt 装好的同名包；运行时默认由系统的库缓存
（`ldconfig`）决定，会加载装好的版本，`source` 之后才优先用工作区里的。脚本只改环境变量，
不改编出来的 `.so`，所以 `release` 打的 deb 不受影响。

#### 多个工作区叠加（underlay）

一个工作区是一层，下层叫 underlay，叠在上面的叫本层。不需要任何配置文件。
下面建两个平级的工作区，第二层的包依赖第一层的包（不要把 `ws_b` 建在 `ws_a` 里面：
`build` 会扫描整个工作区目录，里面的包会被当成 `ws_a` 的包）：

```
work/                 # 任意父目录
├── ws_a/             # 第一层（underlay）
│   ├── base-lib/     # create package 生成的包
│   └── install/      # build 生成
└── ws_b/             # 第二层，叠在 ws_a 上面
    ├── user-lib/     # 依赖 base-lib
    └── install/
```

层级不靠目录结构，靠环境变量：编译 `ws_b` 前先 `source ws_a/install/setup.bash`，
`ws_a` 的路径进了 `AIROS_PREFIX_PATH`，`ws_b` 的 `build` 就把它当作 underlay，并记进自己的 `install/setup.bash`。

```bash
# 第一层：工作区 ws_a，里面有包 base-lib
mkdir ws_a && cd ws_a
airospkg create package base-lib              # 在当前目录生成包 base-lib/
airospkg build                                # 编译工作区里所有包
source install/setup.bash                     # 加载这一层
cd ..

# 第二层：工作区 ws_b，里面有包 user-lib，它依赖 ws_a 的 base-lib
mkdir ws_b && cd ws_b
airospkg create package user-lib              # 生成 user-lib/
# 编辑 user-lib/airospkg.xml，加一行：<depend>base-lib</depend>
airospkg build                                # 编译时能用到 ws_a 的包
source install/setup.bash                     # 只需要这一个，它会先加载 ws_a
```

`build` 找的是当前目录下带 `airospkg.xml` 的包，所以必须先在工作区里 `create package`（或把已有的包放进来）。
第二层编译前要先 `source` 第一层，`build` 才能从 `AIROS_PREFIX_PATH` 读到它。

规则：

- **依赖怎么找**：写成 `<depend>名字</depend>`（不带 `type`）的依赖，先在本工作区找，再按
  `AIROS_PREFIX_PATH` 的顺序在 underlay 里找。同名包只取一个，来自同一层，头文件和库不会混用。
  underlay 里的包依赖的其他 underlay 包（记录在各包的 `share/airos/index/<包名>`）也会一起带上。
- **覆盖**：本工作区的包与 underlay 的包同名时，本工作区的优先，不比较版本。构建时会列出
  `base-lib overrides the underlay package at ...`。`setup.bash` 还会把被覆盖包在 underlay 里的路径
  从环境变量里去掉。
- **覆盖后的一致性检查**：构建所需的 underlay 包里，凡是直接或间接依赖被覆盖包的，都是针对旧版本编的，
  必须把它的源码也放进本工作区重编，否则报错并列出这些包（`user-lib (...) depends on the overridden
  package base-lib, add it to the workspace to rebuild it`）。和构建无关的 underlay 包不受影响。
- **underlay 的位置记两份**：`setup.bash` 对每个 underlay 先试相对本层 `install/` 的路径
  （如 `../../ws_a/install`），找不到再用构建时的绝对路径。所以几个工作区一起挪位置、或者在容器里
  挂载到别的目录，都能直接 `source`；只挪了其中一个、underlay 不在了，会提示
  `underlay ... not found, skipped`，本层的包仍然可用。
- **不编译、只重新生成脚本**：`airospkg build --setup-only`。在加载了当前 underlay 的 shell 里运行，
  按 `install/` 里已有的包和当前的 `AIROS_PREFIX_PATH` 重写 `setup.bash` 和 `local_setup.bash`，
  用于挪了位置、换了 underlay 之后，不用重新编译。
- **构建要在只加载了 underlay 的 shell 里做**。如果环境里有本工作区自己 `install/` 的路径
  （`source` 过自己的 `setup.bash` 再编译），这些路径会被忽略并给出警告，避免用上一次的结果当自己的 underlay。

### release

把已经 `build` 好的包打成 deb。deb 的内容就是 `install/<包名>` 目录里的全部文件，
需要随包安装其他文件（配置、数据、模型等），在 `CMakeLists.txt` 里用 `install()` 指定安装位置：

```cmake
install(FILES conf/demo.conf DESTINATION conf)
install(DIRECTORY models/ DESTINATION share/models)
```

```bash
airospkg release                           # 每个包一个 deb，输出到 ./release
airospkg release -p airos-foundation --output out --prefix /opt/airos
```

- 先要 `build`，没有 `install/<包名>` 会报错。
- 版本号只来自 `airospkg.xml` 的 `<version>`，命令行没有指定版本的参数，要换版本就改 `<version>` 再 `release`。
  deb 名：`<name>_<version>_<arch>.deb`。`<version>` 的转换：`local` 或没写变成 `0.0.0+local`；
  数字开头的（`1.2.0`）原样使用；不是数字开头的（`rc1`）前面加 `0~`（`0~rc1`），因为 Debian 版本号必须以数字开头。
- `Depends`：`<depend type="apt">` 的包（写了 `version_eq` 就是 `(= 版本)`），加上工作区内依赖（`(>= 版本)`）。
  范围约束不会写进去，见第 4 节的版本约束。
- 装好之后的目录，根是 `/opt/airos`：
  - `packages/<包>/<版本>/`：包的文件；`packages/<包>/latest` 指向当前版本；
  - `include/<包名>`：指向 `packages/<包>/latest/include/<包名>` 的链接，`#include "<包名>/xxx.h"` 靠它；
  - `lib/<包>`：指向 `packages/<包>/latest/lib`，库目录由 postinst 写进 `/etc/ld.so.conf.d/airos-<包>.conf`；
  - `share/packages/<包>/airospkg.xml`：包的清单。
- 卸载用 `apt-get remove <包>`，上面的链接和 `ld.so.conf.d` 文件都会清掉。airospkg 本身没有卸载命令。

### bundle

把选中包的安装产物打成**一个** tar.gz，在目标机器上解压就能运行，不用安装。需要先 `build`。
和 `release` 一样，打包的是 `install/<包名>` 里的内容，目录结构不变，只有 `build` 自己加的 `share/airos/`（依赖索引）不带。
需要额外的文件（模型、数据等），在 `CMakeLists.txt` 里用 `install()` 装进去就会带上。

```bash
airospkg build
airospkg bundle                      # 工作区里所有已构建的包，合并成一个 tar，输出 ./bundle/<名字>.tar.gz
airospkg bundle -p demo-comp         # 只打这个包和它在工作区内依赖的包
airospkg bundle -p demo-comp --name demo-comp-1.0 --output out
airospkg bundle --libs               # 同时带上依赖的 .so，见下
airospkg bundle -p a b --entry-package a   # 选中的包里有多个带 run.sh 时，指定用哪一个
```

- 文件名默认 `<包名>-<版本>-<架构>.tar.gz`，版本的写法和 `release` 一样（`local` 是 `0.0.0+local`）；
  打了多个包时是 `airos-bundle-<架构>.tar.gz`。`--name` 改名，`--output` 改输出目录（默认 `./bundle`）。
- `-p` 按路径前缀匹配：`-p airos-pp` 会把 `airos-pp-python` 也选上，只要一个包时写 `-p airos-pp/`。
- 选中的包里有多个带 `run.sh` 的，必须用 `--entry-package <包名>`（包名，不是路径）指定入口，否则报错；
  tar 里只保留这个包的 `run.sh`。只有一个包带 `run.sh` 时不用指定。
- 打包前检查 `airospkg.xml` 里声明的外部依赖都已装好（apt 包、system 依赖、archive），缺了会报错。
- 包里有 dag 时，本机要装有 `mainboard`（airos-cyber），它会被复制进 tar 的 `bin/`。

在目标机器上：

```bash
tar xzf demo-comp-1.0.tar.gz

# 方式一：在自己的 shell 里初始化环境（bash），再启动
#   必须用 source，不能直接执行 setup.bash：直接执行时环境变量只在子进程里生效
source ./demo-comp-1.0/setup.bash
mainboard -d demo_comp.dag -p demo_comp

# 方式二：运行包自带的 run.sh，它自己 source setup.bash，再启动包
./demo-comp-1.0/run.sh

# 方式三：用 airospkg 部署，之后用 run / status / stop / rollback 管理，见"部署到设备"
airospkg install demo-comp-1.0.tar.gz
```

解开后的目录：

```
setup.bash            设置库路径、cyber 的搜索路径和 CYBER_PATH（`source` 它；重复 `source` 不会重复添加）；
                      导出 AIROS_BUNDLE_DIR 指向这个目录
run.sh                包自带的启动脚本（create package 生成的，可以改）：先 source setup.bash，再启动包
lib/                  包自己安装的库（加 --libs 时还有依赖的库）
bin/                  包的可执行文件；包里有 dag 时还有 mainboard
dag/ conf/ launch/    包的运行配置
cyber/conf/           cyber 启动时读的配置（cyber.pb.conf 等）
airos.manifest.yaml   包名、版本、架构，以及 airospkg.xml 里声明的输入输出通道和能力项；install 和 status 读它
system-deps.json      声明了 system 依赖时才有：这些依赖的头文件目录、库目录和链接名
```

默认带什么、不带什么：

- 只复制包自己 `install/` 里的内容，不复制 apt、Cyber、CUDA、Paddle、TensorRT 或其他外部共享库。
  目标环境必须有 `airospkg.xml` 里声明的依赖：相同的 apt 包、同路径的 system 依赖、兼容的 ABI。
- 目标机器的 glibc 不能比打包机器的旧（glibc 不会被打进去）。
- 不会复制 `dlopen()` 动态加载的库（打包时会给出警告），也不会复制没有用 `install()` 安装进包的文件；
  不包含 cyber 的命令行工具。
- 有多个 dag 时，在 `run.sh` 里为每个 dag 启动一个 `mainboard -d <dag> -p <进程组>`（模板里留了位置），
  模板的 `run.sh` 会等任一个 mainboard 退出，然后把其余的也停掉。
- python 包（`--type executable --language python`）也支持：tar 里带有解释器和标准库
  （`bin/python3`、`lib/python3.10/`），依赖的 python 包（如 `python3-protobuf`）在
  `lib/python3/dist-packages/`，cyber 的 python 模块和 `airos.runtime` 在 `pylib/`；
  节点脚本在 `share/<包>/`，`run.sh` 启动它（`python3 <脚本>`）。目标机器不需要装 python，
  体积会大一些。
- `airos.manifest.yaml` 由 `bundle` 生成：包名、版本、架构取自 `airospkg.xml`，输入输出通道和能力项
  取自 `airospkg.xml` 里的 `<runtime>` 和 `<capabilities>`（写法见第 4 节）。没写 `<runtime>` 时打包会提示
  `no <runtime> channels in airospkg.xml`，`status` 里就没有通道信息。多个包合并时，各包的通道和能力项会合并到一起。

**`--libs`：把依赖的库一起带上。** 加了它，打包时用 `ldd` 找出程序实际加载的共享库（包括库依赖的库），
复制进 `lib/`，但目标镜像里已经有的同一版本不复制。`ldd` 会到 `airospkg.xml` 里 `system` 依赖的 `lib_dirs`
里找库，所以装在自己目录里的库（如 `/workspace/env/paddle_inference/paddle/lib`）也能找到；
找不到的库会给出警告，并且它们和它们依赖的库都不会被带上：

- 比较的是库的名字和内容校验和（sha256），所以 CUDA、TensorRT、Paddle 以及 apt 装的库都按同样的规则处理。
  镜像里同名但内容不同（版本不同）的库仍然会复制。
- glibc 和 NVIDIA 驱动的库（`libcuda`、`libnvidia-*` 等）一律不复制：前者要和目标机器的系统匹配，
  后者由宿主机的驱动提供。
- 比较的对象是运行 tar 包的发布镜像：基础镜像（CUDA、TensorRT、Paddle）加上已经装好的 `airos-debs`
  和 `airos_sdk` 的包。所以 `libglog`、`libfastrtps`、`libairos_*` 这些库也在清单里，tar 里不会再带一份，
  **目标机器必须是这个发布镜像**。
- 同一个库可能有好几个名字（`libprotobuf.so` 和 `libprotobuf.so.3.14.0.0`），拷贝时这些名字都会保留。
- 运行 tar 包要用 `run.sh`，或者先 `source setup.bash`；直接运行 `bin/` 里的程序不会设库路径。

库清单随 airospkg 发布，按架构区分，打包时按本机架构选用，目前有 `amd64.txt` 和 `arm64.txt`。

### 部署到设备（install / run / stop / status / rollback / versions / describe）

目标机器上装好 airospkg 后，不用手工解压，用下面的命令管理 `bundle` 打的包。一个包可以同时部署
多个版本，用 `current` 链接指定正在使用的那个，所以能回滚；每个包有自己的进程组、日志和状态。

默认的目录（都可以用选项改）：

```
/home/airos/os/package/<包名>/<版本>/      部署的 bundle 解压后的内容
/home/airos/os/package/<包名>/current      链接，指向当前使用的版本
/home/airos/os/package/<包名>/previous     链接，指向 current 上一次指向的版本，rollback 的目标
/home/airos/os/package/<包名>/run.json     运行中才有：run.sh 的 pid、进程组 id、版本、启动时间
/var/log/airos/<包名>/<包名>.log           进程组的全部输出（追加写）
/var/lib/airos/state.yaml                  各包开关项（item）的启用状态，见 status
```

`--root <目录>` 换部署根目录，`--log-dir <目录>` 换日志目录。默认部署目录在 `airos` 用户的家目录下，
其他用户请用 `--root` 指向自己有写权限的目录。所有命令都接受 `--json`：输出一行
`{"code": 0, "message": "...", "data": {...}}`，`code` 非 0 表示失败（此时 `data` 为 null），给 AirosManager 用。

```bash
airospkg install demo-comp-1.0.0-amd64.tar.gz              # 部署，设为当前版本；正在运行就重启
airospkg install demo-comp-1.0.0-amd64.tar.gz --force      # 这个版本已经部署过，覆盖它
airospkg install demo-comp-0.9.0-amd64.tar.gz --allow-downgrade   # 允许装比当前版本旧的版本
airospkg install demo-comp-1.0.0-amd64.tar.gz --from /data/bundles   # 文件在这个目录里

airospkg run demo-comp                   # 启动当前版本
airospkg status                          # 所有已部署的包
airospkg status demo-comp -w 1           # 只看这个包，每秒刷新
airospkg stop demo-comp                  # 停止
airospkg versions demo-comp              # 磁盘上有哪些版本，哪个是 current / previous
airospkg rollback demo-comp              # 回到上一个版本
airospkg rollback demo-comp --version 1.0.0   # 切到指定的已部署版本
airospkg describe demo-comp              # 当前版本的 manifest
airospkg describe demo-comp@1.0.0        # 指定版本的 manifest
```

**install**

把 tar 包解到 `<root>/<包名>/<版本>/`（先解到临时目录再改名，中途失败不会留下半个版本），
然后把 `current` 指向它，`current` 原来指向的版本变成 `previous`。

- 包正在运行时：换了版本会先停掉，再启动新版本；新版本起不来（`run.sh` 立刻退出）就切回旧版本
  重新启动，并报错。同一版本加 `--force` 重装时，正在运行也会重启。停止着的包保持停止，不会自动启动。
- 同一版本已经部署过时报错，`--force` 覆盖。版本号比当前的低时报错，`--allow-downgrade` 允许
  （只比较版本号开头的数字，`1.10` 比 `1.9` 新；比不出来的只给警告）。
- 只接受 `bundle` 打的包：里面要有 `airos.manifest.yaml`，顶层只能有一个目录，包的架构要和本机一致，
  否则拒绝安装，不会动已经部署的版本。
- `--from <目录>`：`<file>` 是相对这个目录的路径。`--log-dir` 指定重启时的日志目录（默认 `/var/log/airos`）。

**run**

在 `<root>/<包名>/<current>/` 下执行 `bash run.sh`，放进一个新的进程组（会话），`run.sh` 启动到后台的
进程也属于这个包，`stop` 会一起停掉。启动后把 pid、进程组 id、版本、启动时间写到 `run.json`，
进程组的输出追加到 `<log-dir>/<包名>/<包名>.log`。运行时给 `run.sh` 的环境变量：
`AIROS_PACKAGE_NAME`（包名）、`AIROS_PACKAGE_VERSION`（版本）。

- 一个包在一台设备上只运行一份，已经在运行时再 `run` 会报错。
- `run.sh` 启动后立刻退出（半秒内）而且没有留下子进程，算启动失败，看日志。
- 不要求 `run.sh` 有执行权限。

`run.sh` 要满足的要求（`create package` 生成的模板已经满足）：

- 自己 `source` 同目录的 `setup.bash`，或者在没有 `setup.bash` 时用当前环境；
- 留在前台：进程放到后台启动时，用 `wait` 等它们，并用 `trap 'kill $(jobs -p) 2>/dev/null' EXIT`
  在退出时停掉其余进程，这样 `stop` 发的 SIGTERM 能停掉整个进程组；
- 不要再用 `setsid`、`nohup`、`daemon` 之类脱离进程组，否则 `stop` 停不掉，`status` 也看不到进程。

**stop**

向进程组发 SIGTERM，过了 `--timeout` 秒（默认 10）还有进程存活就发 SIGKILL。没在运行的包不算错误，
输出 `was not running`。

**status**

不带参数显示所有已部署的包。先是一张表：每个包一行合计，下面每个进程一行：

```
PACKAGE              VERSION    STATUS   PROCS   CPU%  MEM(MB)    UPTIME
────────────────────────────────────────────────────────────────────────
demo-comp            1.0.0      running      2   12.3       85     3h02m
   12345  mainboard -p demo_comp                 12.1       80     3h02m
   12340  bash run.sh                             0.2        5     3h02m
```

然后每个包的详情：声明的输入、输出通道（来自 `airos.manifest.yaml`），能力（capability）和它下面的
开关项（item）。消息频率不在这里显示，由 AirosManager 从 cyber 的通道统计里填。

- `mainboard` 进程按进程组名（`-p`）或 dag 文件名显示，其他进程显示命令行。
- 开关项的状态来自 `--state` 指定的文件（默认 `/var/lib/airos/state.yaml`），格式：

  ```yaml
  packages:
    demo-comp:
      items:
        incident.a: { enabled: true }
        incident.b: { enabled: false }
  ```

  没写的项算禁用。显示 `enabled, effective` 表示已启用并且包在运行（生效）；`enabled, inactive`
  表示已启用但包没在运行；`disabled` 表示没启用。
- `-w/--watch <秒>` 设置刷新间隔，`Ctrl+C` 退出；`-w 0` 只输出一次。不加时，输出到终端就每 2 秒
  刷新一次，输出到文件或管道就只输出一次。

**rollback**

不带 `--version` 时把 `current` 指向 `previous` 的版本，`previous` 变成刚离开的版本，
所以连续执行两次就回到原来的版本。没有 `previous`（只部署过一个版本）时报错。
`--version <版本>` 改为切到指定的已部署版本，版本不在磁盘上时报错。包在运行时会重启，
新版本起不来就切回原来的版本重新启动。

**versions**

一行一个版本，后面标 `current`、`previous`、`running`。版本按数字顺序排列（`1.9` 在 `1.10` 前面）。

**describe**

打印一个已部署版本的 manifest（JSON）：`package`（名字、版本、架构）、`runtime`（输入、输出通道）、
`capabilities`（能力和开关项）。不带 `@版本` 时是当前版本。

**输出**

不加 `--json` 时：`status`、`versions`、`list` 打印表格，其他命令成功后把返回的数据（如安装路径、是否重启、
pid）以 JSON 打印在日志下面。失败时退出码非 0。

### list

列出部署在设备上的包，一行一个：`名字 当前版本 running/stopped`。
默认读 `/home/airos/os/package`，用 `--root` 换目录，`--json` 输出 JSON（给 AirosManager 用，
每个包还带 `previous`、磁盘上的全部版本 `versions`）。

```bash
airospkg list                                  # 已部署的包
airospkg list --names-only                     # 只要名字
airospkg list --json
```

所有版本的明细用 `airospkg versions <包>`（见"部署到设备"）。

加 `--workspace` 列当前目录（工作区）里的源码包，一行一个：`名字 路径 (语言)`。语言是根据包目录里的源码判断的：有 C/C++ 源码是 `C++`，
只有 `.py` 是 `Python`，只有 `.proto` 的消息包算 `C++`（用 protoc 生成 C++ 库），判断不出来显示 `-`。
`--paths-only`、`--absolute-paths`、`-t` 和 `--packages-*` 只对工作区有意义，要和 `--workspace` 一起用。

```bash
airospkg list --workspace                      # 按名字排序
airospkg list --workspace -t                   # --topological-order，依赖在前
airospkg list --workspace --names-only         # 只要名字
airospkg list --workspace --paths-only         # 只要路径（相对工作区）
airospkg list --workspace --absolute-paths     # 路径用绝对路径
airospkg list --workspace --packages-up-to deep-app --names-only
```

`list` 不列系统里用 apt 装的包。看装了哪些包用
`dpkg -l | grep -E '^ii +(airos|bvar|gperftools)'`，或者看 `/opt/airos/packages/`。

### graph

显示工作区里包的依赖图，按依赖顺序排列。默认是字符画：每个包一列，在某个包那一行里，
`+` 是它自己所在的列，`*` 表示那一列的包直接依赖这一行的包，`.` 表示传递依赖。

```
$ airospkg graph
core-base         +*.*..  [workspace] /path/deep_demo/libs/core/base
core-util          +* ..  [workspace] /path/deep_demo/libs/core/util
vision-image        + *.  [workspace] /path/deep_demo/libs/vision/image
vision-calib         +*.  [workspace] /path/deep_demo/libs/vision/calib
perception-camera     +*  [workspace] /path/deep_demo/modules/perception/camera
deep-app               +  [workspace] /path/deep_demo/apps/vendor/demo/app
```

怎么读：每一行是一个包，每一列也对应一个包，列的顺序和行的顺序相同。看某一行，从左到右依次是各列的包：
`+` 是这个包自己，`*` 表示那一列的包直接依赖这一行的包，`.` 表示间接依赖，空白表示无关。
例如 `core-base` 那一行 `+*.*..`：第 2 列的 `core-util` 和第 4 列的 `vision-calib` 直接依赖它，
第 3 列的 `vision-image`、第 5 列的 `perception-camera`、第 6 列的 `deep-app` 间接依赖它。

每行末尾是这个包在哪里（绝对路径）：`[workspace]` 是工作区里的包的源码目录，`[underlay]` 是来自前面加载的层
的包的安装前缀。工作区的包依赖的 underlay 包（包括它们依赖的 underlay 包）也会画进来，所以能看到依赖落在哪一层：

```
$ source ws_a/install/setup.bash && cd ws_b && airospkg graph
base-lib +*.  [underlay] /path/ws_a/install/base-lib
user-lib  +*  [underlay] /path/ws_a/install/user-lib
app        +  [workspace] /path/ws_b/app
```

```bash
airospkg graph --legend                        # 先输出上面的图例
airospkg graph --dot | dot -Tpng -o graph.png  # DOT 格式，用 graphviz 画图，箭头从依赖者指向被依赖者
airospkg graph --dot --dot-cluster             # 按目录把包分组
airospkg graph --packages-up-to vision-image   # 只画选中的包
airospkg graph --no-underlay                   # 不画 underlay 里的包，只画工作区的
```

### info

不编译，只列出一个包的依赖。解析方式和 `build` 一致：先在工作区里找，再按 `AIROS_PREFIX_PATH` 在 underlay
层里找，apt 依赖查 dpkg 里的已安装版本。不访问远端仓库。

```bash
airospkg info deep-app                              # 直接依赖
airospkg info deep-app --with-indirect              # 直接和间接依赖，缩进成树；重复出现的标 (listed above)
airospkg info core-base --depends-on                # 哪些包直接依赖它
airospkg info core-base --depends-on --with-indirect   # 直接或间接依赖它的包，标出经过哪个包
airospkg info libs/vision/image --directory         # 用目录指定包
```

`list` 和 `graph` 看的是整个工作区，`info` 看的是一个包的依赖明细。每行是：依赖名、来源
（`workspace` / `underlay` / `apt` / `archive` / `unresolved`）、版本和位置。

- 依赖写了版本约束时，行尾带检查结果，如 `[>= 1.0.0: ok]` 或 `[>= 2.0: NOT met]`。
- `unresolved` 表示没写 `type` 的依赖在工作区和 underlay 里都找不到（`build` 里会被忽略并给出警告）。
- apt 依赖显示已安装版本，没装显示 `NOT installed`。查询的名字也可以是 apt 包，用于 `--depends-on`。

### clean

清理 `build` 产生的东西：包目录里的 `build/`（cmake 缓存和中间文件）和工作区的 `install/<包名>`。

```bash
airospkg clean                 # 所有包的 build/，以及整个 install/（含 setup.bash）
airospkg clean -p demo-comp    # 只清这个包，它依赖的包不动
```

`-p` 和 `build -p` 一样给相对工作区的路径，给目录就包括它下面的包。包里的 `build/`
目录只有放着 `CMakeCache.txt`（确实是 cmake 建的）才会删，否则提示后跳过，避免误删
自己放在 `build/` 里的源码。清理后下一次 `airospkg build` 会重新配置、整个重编。

## 4. airospkg.xml

```xml
<package format="2">
  <name>my-pkg</name>
  <version>1.0.0</version>
  <description>一句话描述</description>
  <maintainer email="me@example.com">me</maintainer>
  <license>Apache License 2.0</license>
  <type>module</type>
  <src_path>path/to/my-pkg</src_path>
  <builder>cmake</builder>

  <!-- 工作区内的另一个包（按 <name> 匹配）：先编它，再注入它的头文件和库 -->
  <depend>other-pkg</depend>

  <!-- apt 依赖；lib_names 是要显式链接的库名（去掉 lib 和 .so） -->
  <depend type="apt" version_eq="10.0.0" lib_names="cyber">airos-cyber</depend>
  <depend type="apt" lib_names="glog">airos-3rd-glog</depend>

  <!-- 头文件不在默认搜索路径里时，用 include_dirs / lib_dirs 指出来 -->
  <depend type="apt" include_dirs="/usr/include/opencv4"
          lib_names="opencv_core,opencv_imgcodecs">libopencv-dev</depend>

  <!-- 机器上已装好的库；不会由 airospkg 下载或安装 -->
  <depend type="system"
          include_dirs="/usr/local/cuda/include"
          lib_dirs="/usr/local/cuda/lib64"
          lib_names="cudart,cublas">cuda</depend>
</package>
```

- `<src_path>` 是包目录相对工作区的路径。
- `<builder>` 目前只支持 `cmake`；不写也是 `cmake`。
- `airos-*` 的包来自系统里已经配置好的 airos apt 源，`airospkg.xml` 里不用再声明源。

四种依赖：

| 写法 | 含义 |
|---|---|
| `<depend>名字</depend>`（不带 `type`） | 工作区内的包，或 underlay 里的包 |
| `type="apt"` | 用 apt 安装；已装且版本符合的会跳过 |
| `type="system"` | 机器上已有的库或 SDK（基础环境预装的，或用户自己安装的），由 `include_dirs`/`lib_dirs`/`lib_names` 指定头文件和链接方式，只检查，不安装 |
| `type="archive"` | 下载并解压的工具，见下面的 archive 依赖 |

### apt_source 和 archive 依赖

厂商可以新增配置自己的 apt 软件源，用于厂商deb包的上传。

```xml
<!-- 额外的 apt 源。key_url 指向公开的 gpg key（也可用 key_file，相对 data/apt_keys/） -->
<apt_source name="airos-local" key_url="https://example.com/deb.gpg.key">
  deb [signed-by=/etc/apt/keyrings/airos-local.gpg] https://example.com/airos jammy main
</apt_source>

<!-- 下载并解压的工具：{version}、{arch} 会被替换 -->
<depend type="archive" name="protoc" version_eq="3.14.0"
        url="https://github.com/protocolbuffers/protobuf/releases/download/v{version}/protoc-{version}-linux-{arch}.zip"
        extract="/usr/local">protoc</depend>
```

- `apt_source` 写入 `/etc/apt/keyrings/<name>.gpg` 和 `/etc/apt/sources.list.d/<name>.list`。示例没有写 `arch=`，apt 按本机架构
  （amd64 或 arm64）取对应索引，源需要同时提供这两种架构。示例固定 `jammy`，其他发行版要自己改源行。
  
- `archive` 用 `/var/lib/airospkg/archives/` 下的标记保证只下载解压一次。protoc 要 3.14 以上（Ubuntu 自带的 3.12 会报
  `This file was generated by an older version of protoc`），所以用 `archive` 声明；也可以用 `airos-3rd-protobuf` 包。

**apt_pin：把一类 apt 包钉在一个版本系列上。** 不写时 apt 会给传递依赖选仓库里最新的版本；
仓库里同时有新旧几个版本时（如 `airos-cyber` 10.x 和 11.x），用 `apt_pin` 把它们钉在和你的包
一致的版本上：

```xml
<apt_pin package="airos-*" version="10.0.0"/>        <!-- 精确版本 -->
<apt_pin package="airos-*" version="10.0*"/>         <!-- 通配：10.0.x 系列 -->
```

- `package`、`version` 都是必填，支持 `*` 通配；`priority` 可选，默认 1001。
- 写入 `/etc/apt/preferences.d/airospkg.pref`，在 apt 解析依赖之前生效，所以 `deps install` 装的、
  以及之后手工 `apt install` 的匹配包都会落在钉住的版本系列里。
- 只对仓库里有匹配版本的包起作用：`airos-3rd-*` 这类版本号是 `9.0.0-alpha3-r1` 的包，仓库里没有
  `10.0.x` 就保持它自己的版本。
- 已经装了系列之外的版本（如钉 `10.0.0` 却装了 `11.0.0`），`deps install` 会把它换成仓库里匹配的版本；
  仓库里没有匹配版本、已装的又比钉的版本新，只给警告。
- 多个包对同一个 apt 包写了不同的 `apt_pin` 版本会报错。

**`type="apt"` 的头文件和库目录。** 通常不用写：`airospkg` 装完包后会自动找到它的 `include/`
目录和库。只有头文件装在编译器默认不搜的目录、又不在叫 `include` 的目录里时才需要，比如 OpenCV
的头文件在 `/usr/include/opencv4`。`include_dirs`、`lib_dirs` 都是绝对路径，多个用逗号或分号分隔，
分别加进 CMake 的 `AIROS_DEP_INCLUDE_DIRS`、`AIROS_DEP_LIB_DIRS`。
这些路径会随工作区依赖传播：包 B 依赖工作区里的包 A（或 A 所在 underlay 上）时，A 的 apt 依赖里手写的
`include_dirs`、`lib_dirs` 也会注入 B。A 的公开头文件里 `#include <Eigen/Geometry>` 这类情况，B 不用再声明一遍。
`lib_names` 不传播：B 直接用到谁的符号，就自己声明谁。

### system 依赖

`system` 依赖用来声明机器上已经装好、不由 airospkg 管理的库或 SDK，可以是基础环境预装的（CUDA、TensorRT、Paddle），
也可以是用户自己安装的任意软件包（装在 `/usr/local`、`/opt` 等任何位置）。airospkg 不安装它，只按下面的属性告诉编译和运行时怎样找到、怎样链接它：

- `include_dirs`、`lib_dirs` 用绝对路径，多个值用分号或逗号分隔；
- `include_dirs` 注入头文件搜索路径；
- `lib_dirs` 注入库搜索路径和运行时 `LD_LIBRARY_PATH`；
- `lib_names` 注入 CMake 的 `AIROS_DEP_LIBS`。写链接名（不带 `lib` 前缀和后缀，如 `paddle_inference`）时按 `-l` 链接，
  同一目录有 `.so` 和 `.a` 时链接 `.so`；要指定文件，或者要链接静态库，写完整文件名（如 `libpaddle_inference.a`、
  `libfoo.so.1`），会按 `-l:libpaddle_inference.a` 链接，不会再加 `lib` 前缀；
- 依赖名本身（上面例子里的 `cuda`）只是个名字，不会用来推断路径；
- `deps install` 检查目录存在，并且每个库名在 `lib_dirs` 里能找到 `lib<名字>.so` 或 `lib<名字>.a`
  （只有带版本号的 `.so.12` 不够 `-lcudart` 链接）。缺了就报错，不会通过 apt 安装；`deps install --dry-run` 列出缺失项；
- `release` 不会把 system 依赖写入 deb 的 `Depends`，也不会把它的库打进 deb。库目录记在随 deb 安装的 `airospkg.xml` 里，
  postinst 登记目录并运行 `ldconfig`。目标环境要预装兼容的库，airospkg 不检查版本；
- system 依赖不会通过 deb 传播：包 B 依赖包 A，A 声明了 system 依赖，B 的 deb 不会因此多出依赖。
  B 在同一个工作区、或在 A 所在的 underlay 上构建时，airospkg 会读 A 的清单，继承它的 system 声明并注入编译参数；
  换成独立 deb 安装后，B 要声明自己用到的 system 依赖，或者确保目标环境已经提供；
- `bundle` 默认不复制 system 依赖的库，只把 `lib_dirs` 写进 `setup.bash` 的 `LD_LIBRARY_PATH`，目标环境必须提供相同路径和兼容 ABI；
  加 `--libs` 后 system 依赖的库和其他库一样处理：基础镜像里有相同版本（名字和 sha256 一致）就不复制，没有或版本不同就复制进 `lib/`，此时 `setup.bash` 不再加 `lib_dirs`，避免目标机上的旧版本盖过包内的库。
  NVIDIA 驱动库（`libcuda`、`libnvidia-*`）永远不复制；
- 不支持 `version_*` 属性，也不会自动识别 SDK 版本。可以用 `/usr/local/cuda-11.4/...` 这样的带版本路径，但路径本身不保证 ABI 兼容。
  不要把驱动的 stub 库目录当运行时库目录，NVIDIA 驱动由宿主机提供。

CMake 里使用 airospkg 注入的变量，不要硬编码 `/usr/local/cuda` 或 TensorRT 的系统路径（变量见第 5 节）。

**预装的 CUDA。** 基础镜像里 CUDA 在 `/usr/local/cuda`，cuDNN 和 TensorRT 由 apt 装在系统默认目录
（x86 是 `/usr/include/x86_64-linux-gnu`、`/usr/lib/x86_64-linux-gnu`，arm64 是 `/usr/include/aarch64-linux-gnu`、`/usr/lib/aarch64-linux-gnu`）。安装 airospkg 只写环境脚本，不下载或安装这些库：
`/etc/profile.d/airos-env.sh` 在 source 时把存在的 CUDA 目录加进 `PATH`、`CPATH`、`LIBRARY_PATH`、`LD_LIBRARY_PATH`，
并设置 `CUDA_HOME`。目录不存在就跳过，所以 CUDA 先装后装都行；当前终端用 `source /etc/profile.d/airos-env.sh` 刷新，
之后的交互式 bash 自动加载。

### 版本约束

`<depend>` 可以带下面五个属性，可以组合使用（比如 `version_gte` 加 `version_lt` 表示一个范围），可选填：

| 属性 | 含义 |
| --- | --- |
| `version_eq="1.0.0"` | 等于 |
| `version_gte="1.0.0"` | 大于等于 |
| `version_gt="1.0.0"` | 大于 |
| `version_lte="2.0"` | 小于等于 |
| `version_lt="2.0"` | 小于 |

```xml
<depend version_gte="1.0.0" version_lt="2.0">airos-foundation</depend>          <!-- 工作区内的包 -->
<depend type="apt" version_gte="1.0.0" lib_names="airos_image">airos-image</depend>   <!-- 已安装的包 -->
```

- **工作区内的依赖**：`build` 开始前比较依赖包 `airospkg.xml` 里的 `<version>`，不满足就报错并列出
  （`a requires b >= 2.0, but the workspace package /ws/b is version 1.0.0`），不会开始编译。
  依赖包的版本是 `local` 或没写时只给警告，不检查。
- **apt 依赖**：`deps install` 发现已装版本不满足就去装；`version_eq` 会用 `包=版本` 让 apt 装指定版本，
  范围只能让 apt 装仓库里的候选版本，装完再检查一次，仍不满足就报错
  （`apt package x 1.0.0 is installed, but >= 2.0.0 is required`）。
  多个包对同一个 apt 依赖声明的约束会合并，必须同时满足；`version_eq` 与其他约束矛盾时直接报错。
- **比较规则**用 Debian 的版本顺序（`dpkg --compare-versions`），和 apt 处理 deb 的 `Depends` 时一致：
  `1.10.0` 大于 `1.9.0`，`1.0.0~rc1` 小于 `1.0.0`。
- `release` 目前只把 apt 依赖的 `version_eq` 写进 deb 的 `Depends`（`(= 版本)`），范围约束不会写进去；
  工作区内依赖仍然固定写成 `(>= 当前版本)`。

### runtime 和 capabilities：声明通道和开关项

这两个标签不影响编译，只随 `bundle` 写进 `airos.manifest.yaml`，供设备上的 `airospkg status`、
`describe` 和 AirosManager 读取：

```xml
<!-- 包订阅和发布的 cyber 通道 -->
<runtime>
  <input channel="/airos/perception/obstacles"/>
  <output channel="/airos/planning/traffic_light"/>
</runtime>

<!-- 包提供的能力，以及每项能力下可以开关的项；id 和 item 名用字母、数字、. _ - -->
<capabilities>
  <capability id="traffic.incident">
    <item>incident.a</item>
    <item>incident.b</item>
  </capability>
  <capability id="traffic.flow"/>          <!-- 没有开关项的能力 -->
</capabilities>
```

- `<input>`、`<output>` 的 `channel` 写通道名，`status` 里显示为 Inputs、Outputs。
- `<capability>` 的 `id` 在一个包里不能重复；`<item>` 是开关项的名字，是否启用由设备上的
  `/var/lib/airos/state.yaml` 决定（格式见 `status`），`status` 显示每个项是生效、未生效还是禁用。
- 多个包打成一个 bundle 时，各包的通道和能力项合并写进同一个 manifest，同名的只保留一个。

## 5. CMakeLists.txt 能用的变量

`build` 通过 `-D` 注入：

| 变量 | 内容 |
|---|---|
| `AIROS_DEP_INCLUDE_DIRS` | apt 依赖（含依赖闭包）、`system` 依赖和工作区内依赖的头文件目录 |
| `AIROS_DEP_LIB_DIRS` | 对应的库目录 |
| `AIROS_DEP_LIBS` | 要链接的库名：`lib_names`，加上工作区内依赖（包名里的 `-` 换成 `_`） |

```cmake
target_include_directories(my_target PRIVATE ${AIROS_DEP_INCLUDE_DIRS})
target_link_directories(my_target PRIVATE ${AIROS_DEP_LIB_DIRS})
target_link_libraries(my_target ${AIROS_DEP_LIBS})
```

所以工作区内依赖 `airos-foundation` 对应的库必须叫 `libairos_foundation.so`。
CMake 里不要写死 `/opt/airos` 这类安装路径。

## 6. 例子

### 手写一个只依赖 airos 包的程序（vendor-demo）

`create` 有 cyber 组件和可执行程序两种模板，python 包走可执行程序模板。普通程序（比如只用 airos 的库、不走 cyber）可以手写，
建目录，写三个文件：

```bash
mkdir -p /ws2/vendor-demo/src && cd /ws2/vendor-demo
```

`airospkg.xml`：每个依赖写 `type="apt"`、`version_eq` 和对应的 `lib_names`。

```xml
<package format="2">
  <name>vendor-demo</name>
  <version>1.0.0</version>
  <description>demo</description>
  <maintainer email="demo@example.com">demo</maintainer>
  <license>Apache License 2.0</license>
  <type>module</type>
  <src_path>vendor-demo</src_path>
  <builder>cmake</builder>

  <depend type="apt" version_eq="1.0.0" lib_names="airos_foundation">airos-foundation</depend>
  <depend type="apt" version_eq="1.0.0" lib_names="airos_image">airos-image</depend>
  <depend type="apt" version_eq="1.0.0" lib_names="airos_device_msgs">airos-device-msgs</depend>
</package>
```

`CMakeLists.txt`：

```cmake
cmake_minimum_required(VERSION 3.10)
project(vendor-demo)
set(CMAKE_CXX_STANDARD 17)
if(AIROS_DEP_LIB_DIRS)
  link_directories(${AIROS_DEP_LIB_DIRS})
endif()
add_executable(vendor_demo src/main.cc)
# airos-image 只有 CPU 实现，使用它的头文件必须定义这个宏
target_compile_definitions(vendor_demo PRIVATE PERCEPTION_CPU_ONLY)
target_include_directories(vendor_demo PRIVATE ${AIROS_DEP_INCLUDE_DIRS})
target_link_libraries(vendor_demo ${AIROS_DEP_LIBS})
install(TARGETS vendor_demo RUNTIME DESTINATION bin)
```

`src/main.cc`：建一个 `Blob<float>` 和一个 `RSUData`，打印结果。

```cpp
#include <iostream>

#include "airos-device-msgs/rsu_data.pb.h"
#include "airos-foundation/timer.h"
#include "airos-image/blob.h"

int main() {
  airos::base::Timer timer;
  timer.Start();

  airos::base::Blob<float> blob(std::vector<int>{1, 2, 3});
  os::v2x::device::RSUData data;
  data.set_time_stamp(5);

  timer.End("vendor_demo");
  std::cout << "blob count=" << blob.count() << " ts=" << data.time_stamp()
            << std::endl;
  return 0;
}
```

然后在工作区 `/ws2` 里：

```bash
airospkg deps install     # 依赖已装则不动
airospkg build            # 日志里能看到 install 目录下生成 vendor_demo
/ws2/install/vendor-demo/bin/vendor_demo     # 输出 blob count=6 ts=5
```

### 用 CUDA 编译 .cu 文件

`demo/` 目录只用于开发测试，不随版本发布，所以这里直接给出一个最小的 CUDA 包。目录结构：

```text
cuda-demo/
├── airospkg.xml
├── CMakeLists.txt
└── src/
    ├── main.cc
    └── vector_add.cu
```

`airospkg.xml` 用 `type="system"` 声明 CUDA 的头文件、库目录和要链接的库（`cudart`），airospkg 不安装它：

```xml
<package format="2">
  <name>cuda-demo</name>
  <version>local</version>
  <description>CUDA vector add</description>
  <maintainer email="sample@sample.com">Airos Developer</maintainer>
  <license>Apache License 2.0</license>

  <type>module</type>
  <src_path>cuda-demo</src_path>
  <builder>cmake</builder>

  <depend type="system"
          include_dirs="/usr/local/cuda/include"
          lib_dirs="/usr/local/cuda/lib64"
          lib_names="cudart">cuda</depend>
</package>
```

要用 cuBLAS 就在 `lib_names` 里加上 `cublas`（`cudart,cublas`）；TensorRT、Paddle 同理，再写一个 `type="system"`，
`lib_names` 分别是 `nvinfer`、`paddle_inference`，目录按它们的实际安装位置填。

`CMakeLists.txt`：用 `enable_language(CUDA)` 打开 CUDA，`.cu` 文件和 `.cc` 文件一起放进 `add_executable`，
头文件和库用 airospkg 注入的变量：

```cmake
cmake_minimum_required(VERSION 3.18)
project(cuda-demo)               # 要和 <name> 一致，只写包名

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CUDA_STANDARD 17)
# 用共享的 libcudart，避免和其他 CUDA 库各带一份运行时
set(CMAKE_CUDA_RUNTIME_LIBRARY Shared)
# GPU 算力：75 = Turing，RTX 30 系列是 86。必须在 enable_language(CUDA) 之前设置
if(NOT DEFINED CMAKE_CUDA_ARCHITECTURES)
  set(CMAKE_CUDA_ARCHITECTURES 75)
endif()
# 基础镜像是 CUDA 11.4，它的 nvcc 配合 Ubuntu 22.04 默认的 GCC 11 会在 glibc 头文件上报
# attribute "__malloc__" does not take arguments，.cu 文件的宿主编译器要改用 g++-10
find_program(CUDA_HOST_CXX_COMPILER NAMES g++-10)
if(CUDA_HOST_CXX_COMPILER AND NOT DEFINED CMAKE_CUDA_HOST_COMPILER)
  set(CMAKE_CUDA_HOST_COMPILER ${CUDA_HOST_CXX_COMPILER})
endif()
enable_language(CUDA)            # 需要 nvcc 在 PATH 里（/usr/local/cuda/bin）

if(AIROS_DEP_LIB_DIRS)
  link_directories(${AIROS_DEP_LIB_DIRS})
endif()

add_executable(cuda_demo src/main.cc src/vector_add.cu)
target_include_directories(cuda_demo PRIVATE ${AIROS_DEP_INCLUDE_DIRS})
target_link_libraries(cuda_demo ${AIROS_DEP_LIBS})

install(TARGETS cuda_demo RUNTIME DESTINATION bin)
```

`AIROS_DEP_INCLUDE_DIRS`、`AIROS_DEP_LIB_DIRS`、`AIROS_DEP_LIBS` 来自 `airospkg.xml` 里的 `include_dirs`、`lib_dirs`、
`lib_names`，所以 CMake 里不写死 `/usr/local/cuda`。

`CMAKE_CUDA_HOST_COMPILER` 必须在 `enable_language(CUDA)` 之前设置，否则 CMake 已经记下默认的 GCC 11。

源码：

```cpp
// src/vector_add.cu
#include <cuda_runtime.h>

__global__ void add(const float* a, const float* b, float* c, int n) {
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n) c[i] = a[i] + b[i];
}

bool vector_add(const float* a, const float* b, float* c, int n) {
  float *da, *db, *dc;
  size_t bytes = n * sizeof(float);
  cudaMalloc(&da, bytes); cudaMalloc(&db, bytes); cudaMalloc(&dc, bytes);
  cudaMemcpy(da, a, bytes, cudaMemcpyHostToDevice);
  cudaMemcpy(db, b, bytes, cudaMemcpyHostToDevice);
  add<<<(n + 255) / 256, 256>>>(da, db, dc, n);
  cudaError_t err = cudaMemcpy(c, dc, bytes, cudaMemcpyDeviceToHost);
  cudaFree(da); cudaFree(db); cudaFree(dc);
  return err == cudaSuccess;
}
```

```cpp
// src/main.cc
#include <cstdio>
#include <vector>

bool vector_add(const float* a, const float* b, float* c, int n);

int main() {
  std::vector<float> a(1024, 1.f), b(1024, 2.f), c(1024);
  if (!vector_add(a.data(), b.data(), c.data(), 1024) || c[0] != 3.f) return 1;
  std::printf("cuda vector add ok\n");
  return 0;
}
```

构建并运行（需要在装有 CUDA 和 GPU 的容器里）：

```bash
airospkg build -p cuda-demo
./install/cuda-demo/bin/cuda_demo        # 输出 cuda vector add ok
```

## 7. 常见问题

| 现象 | 原因和处理 |
|---|---|
| `Unsatisfied dependencies, run deps install first` | 外部依赖没装，运行 `sudo airospkg deps install` |
| `project name '...' does not match package name` | `project()` 要和 `<name>` 一致；`project(x CXX)` 这种带语言的写法解析不了，写 `project(x)` |
| `Can't find any package in workspace` | 当前目录下没有 `airospkg.xml` |
| `Could not find PROTOC` | 当前终端的 `PATH` 里没有 `/opt/airos/bin`（protoc 在 `airos-3rd-protobuf` 里）。`source /etc/profile.d/airos-deps.sh`，或者用交互终端 / `bash -l` |
| `This file was generated by an older version of protoc` | protoc 版本低于 3.14，装 `airos-3rd-protobuf`（带 3.14 的 protoc） |
| `fatal error: google/protobuf/...: No such file` | 缺 protobuf 头文件，依赖里加 `airos-3rd-protobuf` |
| 运行时 `error while loading shared libraries` | 库目录没登记：运行 `sudo airospkg deps install`；`deps install` 是合并写入的，不会互相覆盖 |
| `cyber_monitor` 报 `/apollo/cyber/conf/cyber.pb.conf does not exist`；`cyber_channel` 报 `No module named 'cyber'` | 终端是装包之前打开的，没读到 `/etc/profile.d/airos-deps.sh` 里的 `CYBER_PATH` 和 `PYTHONPATH`。`source /etc/profile.d/airos-deps.sh` 或重新开一个终端 |
| `CMake Error: The current CMakeCache.txt directory ... is different` | 包目录挪过位置，旧缓存指向旧路径。`airospkg clean -p <包>`，或删掉 `<包>/build` |
| 编了新代码但运行的还是旧行为 | 运行时加载的是 `/opt/airos` 里装好的库，先 `source install/setup.bash` |
| `build` 扫到不相关的包 | 用 `-p` 限定到要编的包 |
| `release` 提示找不到 `install/<包名>` | 先 `build` |
| 警告 `<depend>x</depend> is not a package of the workspace and has no type, so it is ignored` | 没写 `type` 的 `<depend>` 只在工作区里按名字找。要用装好的包，写成 `<depend type="apt" lib_names="...">x</depend>` |
| `bundle` 提示 `multiple packages install run.sh: ...` | 选中的包里有多个 `run.sh`，加 `--entry-package <包名>` 指定入口 |
| `install` 提示 `... is missing (bundle made by an old airospkg?)` | tar 包里没有 `airos.manifest.yaml`，不是 `bundle` 打的或是旧版打的，重新 `bundle` |
| `install` 提示 `bundle is for arm64, this device is amd64` | 包的架构和设备不一致，在对应架构的机器上 `bundle` |
| `install` 提示 `... already exists (--force replaces it)` | 这个版本已经部署过，确认要覆盖就加 `--force` |
| `install` 提示 `... is older than the current ...` | 装的版本比当前的低，确认要降级就加 `--allow-downgrade` |
| `run` 提示 `... exited at once with ...` | `run.sh` 启动后立刻退出，看 `/var/log/airos/<包名>/<包名>.log` |
| `run` 提示 `... has no run.sh` | 包里没有启动脚本。用 `create package` 的模板，或在 `CMakeLists.txt` 里 `install()` 一个 `run.sh` |
| `stop` 之后进程还在 | `run.sh` 里用了 `setsid`、`nohup` 等脱离进程组的启动方式，按"部署到设备"里 `run.sh` 的要求改 |

## 8. 已知限制

- `deps install` 需要 root，需要访问 Ubuntu 镜像、系统里已配置的 airos apt 源，用 `archive` 时还要能访问下载地址（如 GitHub）。
- apt 依赖只支持 `version_eq` 写进 deb 的 `Depends`，范围约束只在 `deps install` 时检查。
- 同一工作区内包名（`<name>`）必须唯一。
- cyber 组件的 `.so` 不显式链接 cyber 库，符号在 `mainboard` 加载时解析。
- `bundle` 默认不复制 apt 依赖的共享库；加 `--libs` 才复制 `ldd` 找到、且基础镜像里没有同一版本的 `.so`。
- `install` 只接受 `bundle` 打的、带 `airos.manifest.yaml` 的 tar 包，不装 deb；架构要和设备一致。
- 一个包在一台设备上只运行一份；没有卸载已部署版本的命令，不要的版本直接删 `<root>/<包名>/<版本>` 目录
  （不能删 `current`、`previous` 指向的）。
- `status` 不显示消息频率。
- `bundle` 的 `--libs` 不会复制 `dlopen()` 加载的库，只给警告。
