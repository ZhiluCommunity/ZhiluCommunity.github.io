# AIROS CyberRT 升级适配说明

## 1. 背景与适用范围

本文档面向基于 `airos-edge` 仓库进行开发的研发人员，说明如何由 CyberRT 8.0 升级到 CyberRT 10.0 ，即将原有的 CyberRT 依赖从 `/opt/local/cyber-rt` + `/usr/local` 切换到新版本 `airos-cyber`（deb 安装至 `/opt/airos`）。本文仅面向前期已适配智路OS2.0的项目进行升级指导，新项目推荐使用airospkg包管理方式进行开发。

适用范围：

- 操作系统：Ubuntu 22.04（jammy）；
- 构建方式：Bazel 5.0.0、CMake 3.16 及以上；
- 开发接口：智路OS中间件`middleware/runtime` 封装层接口、原生 `cyber/...` 接口。

核心结论：

| 项目 | 结论 |
|---|---|
| 是否必须安装 airospkg | 否。直接安装 deb 即可完成开发和运行 |
| 是否支持 Ubuntu 18.04 / 20.04 | 否。仅支持 Ubuntu 22.04 |
| 旧 `/opt/local/cyber-rt` 是否可共存 | 文件层面可以共存，但编译和运行时不得与新 SDK 混用 |
| 是否必须修改业务代码 | 仅 `middleware/runtime/src` 需要补充接口；原生 cyber 代码无需修改 |
| 是否必须修改构建配置 | 是。Bazel 和 CMake 均需增加 `/opt/airos` 路径及依赖声明 |

---

## 2. 依赖安装

### 2.1 配置 apt 源

```bash
sudo install -d -m 0755 /etc/apt/keyrings

sudo curl -fsSL https://airos-pkg.bj.bcebos.com/airos/keys/airos.gpg \
  -o /etc/apt/keyrings/airos.gpg

echo 'deb [signed-by=/etc/apt/keyrings/airos.gpg] https://airos-pkg.bj.bcebos.com/airos/core jammy main' \
  | sudo tee /etc/apt/sources.list.d/airos.list

sudo apt-get update
```

### 2.2 安装软件包

```bash
# airos-cyber 的 Depends 已包含 protobuf、glog、gflags、fastdds、proj、
# bvar、gperftools 等依赖，安装该包即可
sudo apt-get install -y airos-cyber

# 如需直接使用 deb 中的 runtime 头文件，再安装 airos-runtime
sudo apt-get install -y airos-runtime
```

如需固定版本：

```bash
sudo apt-get install -y airos-cyber=10.0.0 airos-3rd-protobuf=1.0.0
```

已验证的版本组合：

```text
airos-cyber            10.0.0
airos-3rd-protobuf     1.0.0
airos-3rd-glog         9.0.0-alpha3-r1
airos-3rd-gflags       9.0.0-alpha3-r1
airos-3rd-fastdds-wrap 10.0.0-beta-r1
airos-3rd-proj         9.0.0-alpha3-r1
airos-runtime          1.0.0
```

### 2.3 安装目录

```text
/opt/airos/bin/                       mainboard、cyber_monitor、protoc 等
/opt/airos/include/cyber/             cyber 头文件
/opt/airos/include/glog/              glog 头文件
/opt/airos/include/google/protobuf/   protobuf 3.14.0 头文件
/opt/airos/include/gflags/            gflags 头文件
/opt/airos/include/fastrtps/          FastDDS 2.14 头文件
/opt/airos/include/airos-runtime/     runtime 封装层头文件
/opt/airos/lib/cyber/                 libcyber.so 及各子模块库
/opt/airos/lib/3rd-protobuf/          libprotobuf.so
/opt/airos/lib/3rd-glog/              libglog.so.0
/opt/airos/lib/3rd-gflags/            libgflags.so.2.2
/opt/airos/lib/3rd-fastdds-wrap/      libfastrtps.so.2.14、libfastcdr.so
/opt/airos/lib/3rd-proj/              libproj.so.20
/airos/cyber/conf/                    cyber.pb.conf 等运行配置
/usr/local/lib/libbvar.so             bvar
/usr/local/lib/libtcmalloc*.so        gperftools
```

`/opt/airos/lib/3rd-*` 为符号链接目录，运行时收集路径需使用 `find -L`。

### 2.4 环境变量

将以下内容保存为 `scripts/setup_airos_sdk.sh`：

```bash
#!/usr/bin/env bash
export AIROS_SDK_ROOT=/opt/airos
export CYBER_PATH=/airos/cyber

export PATH="${AIROS_SDK_ROOT}/bin:${PATH}"

if [ -f /etc/profile.d/airos-env.sh ]; then
  source /etc/profile.d/airos-env.sh
fi

# find -L：/opt/airos/lib/3rd-* 为符号链接
export LD_LIBRARY_PATH="$(find -L "${AIROS_SDK_ROOT}/lib" -type d | tr '\n' ':')/usr/local/lib:${LD_LIBRARY_PATH}"

export PYTHONPATH="${AIROS_SDK_ROOT}/python:${PYTHONPATH}"

export CYBER_DOMAIN_ID=${CYBER_DOMAIN_ID:-80}
export CYBER_IP=${CYBER_IP:-127.0.0.1}
export GLOG_log_dir=${GLOG_log_dir:-/tmp}
```

开发终端执行：

```bash
source scripts/setup_airos_sdk.sh
```

仓库根目录原有的 `setup.bash` 中，`source /opt/local/cyber-rt/setup.bash` 及 `/opt/local/*/lib` 相关逻辑应替换为上述内容，避免运行时加载旧版 cyber 库。

---

## 3. 代码修改

### 3.1 runtime 封装层

`middleware/runtime/src` 需与 `airos-runtime 1.0.0` 对齐，补充组件配置路径和节点名接口。修改如下：

修改内容：

1. `air_middleware_component.h` 增加头文件：

```cpp
#include <string>
```

2. 在 `ComponentAdapter<M0>` 与 `ComponentAdapter<NullType>` 两个类中均增加以下内容（方法置于 `RegisterComponent()` 之后、`protected:` 之前；成员置于现有 `private:` 中）：

```cpp
  void RegisterConfigInfo(const std::string &config_file_path,
                          const std::string &node_name) {
    config_file_path_ = config_file_path;
    node_name_        = node_name;
  }

  // dag 中 config_file_path 解析后的路径
  const std::string &ConfigFilePath() const { return config_file_path_; }
  // dag 中的 name
  const std::string &NodeName() const { return node_name_; }

 private:
  std::string config_file_path_;
  std::string node_name_;
```

3. `cyberrt_component.h` 中 `REGISTER_AIROS_COMPONENT_NULLTYPE_CLASS` 与 `REGISTER_AIROS_COMPONENT_CLASS` 两个宏的 `Init()` 中均增加（该语句位于宏定义内，行尾需保留 `\` 续行符）：

```cpp
      impl_.RegisterConfigInfo(ConfigFilePath(),            \
                               node_->Name());              \
```

说明：

- `ConfigFilePath()` 和 `Node::Name()` 在旧版 `/opt/local/cyber-rt` 中同样存在，该修改对旧版兼容；
- 未使用上述接口的业务代码行为不变；
- 使用仓库源码时 include `"middleware/runtime/src/..."`；使用 deb 头文件时 include `"airos-runtime/..."`，两者 API 一致。

### 3.2 原生 cyber 接口

使用 `cyber/cyber.h`、`apollo::cyber::Component`、`CYBER_REGISTER_COMPONENT` 的代码无需修改，只需调整构建时的 include 路径和链接依赖。

---

## 4. Bazel 构建

### 4.1 新增 `third_party/local/cyber-dev.BUILD`

新 cyber 的头文件位于 `include/cyber/...`，库位于 `lib/cyber/**`。新增文件：

```python
load("@rules_cc//cc:defs.bzl", "cc_library")

# 仅头文件：供 mainboard 加载的组件 .so 使用
cc_library(
    name = "cyber_headers",
    hdrs = glob([
        "include/cyber/**/*.h",
        "include/cyber/**/*.hpp",
    ]),
    includes = ["include"],
    strip_include_prefix = "include",
    visibility = ["//visibility:public"],
)

# 头文件 + 完整库闭包：供可执行程序和单元测试使用
cc_library(
    name = "cyber",
    srcs = glob(
        ["lib/cyber/**/lib*.so*"],
        exclude = [
            "lib/cyber/examples/**",
            "lib/cyber/python/**",
            "lib/cyber/ros_bridge/**",
            "lib/cyber/benchmark/**",
        ],
    ),
    deps = [":cyber_headers"],
    linkopts = [
        "-lbvar",
        "-lglog",
        "-lgflags",
        "-lprotobuf",
        "-lprotobuf-lite",
        "-lfastrtps",
        "-lfastcdr",
        "-lproj",
        "-ltcmalloc_minimal",
    ],
    visibility = ["//visibility:public"],
)
```

说明：

- `includes = ["include"]` 同时覆盖 cyber、glog、protobuf、gflags、fastrtps、airos-runtime；
- `libcyber.so` 不能单独链接，`CreateNode`、`Node::Name()` 等符号位于 `libcyber_node.so` 等子库，因此 `srcs` 需包含 `lib/cyber/**`；
- `linkopts` 中的 `-lglog`、`-lprotobuf`、`-lfastrtps` 等为必需项。

### 4.2 修改 `third_party/third_party.bzl`

将 `@cyber` 指向 `/opt/airos`：

```python
    native.new_local_repository(
        name = "cyber",
        build_file = clean_dep("//third_party/local:cyber-dev.BUILD"),
        path = "/opt/airos",
    )
```

`@local` 保持指向 `/usr/local`。

### 4.3 修改 `.bazelrc`

```bash
build --linkopt=-L/opt/airos/lib/cyber
build --linkopt=-L/opt/airos/lib/3rd-protobuf
build --linkopt=-L/opt/airos/lib/3rd-glog
build --linkopt=-L/opt/airos/lib/3rd-gflags
build --linkopt=-L/opt/airos/lib/3rd-fastdds-wrap
build --linkopt=-L/opt/airos/lib/3rd-proj

build --linkopt=-Wl,-rpath-link,/opt/airos/lib/3rd-protobuf
build --linkopt=-Wl,-rpath-link,/opt/airos/lib/3rd-fastdds-wrap

# new_local_repository 指向 /opt/airos 时，Bazel sandbox 可能无法访问该目录。
# 如出现 “references a path outside of the execution root” 或找不到 glog，启用下行。
build --spawn_strategy=local
```

### 4.4 依赖约定

| 构建目标 | Bazel 依赖 | 是否链接 cyber 库 |
|---|---|---|
| 原生 cyber 可执行程序 | `@cyber` | 是 |
| 原生 cyber 组件 `.so` | `@cyber//:cyber_headers` | 否 |
| runtime 可执行程序 | `//middleware/runtime:airosrt` + `@cyber` | 是 |
| runtime 组件 `.so` | `//middleware/runtime:airosrt` + `@cyber//:cyber_headers` | 否 |

建议将 `middleware/runtime/BUILD` 中的 `airosrt` 改为仅依赖头文件：

```python
cc_library(
    name = "airosrt",
    hdrs = glob(["src/*.h"]),
    visibility = ["//visibility:public"],
    deps = ["@cyber//:cyber_headers"],
)
```

并在 `runtime_*_demo`、`runtime_ut` 等可执行目标中补充 `"@cyber"`。

---

## 5. CMake 构建

### 5.1 新增 `cmake/AirosSdk.cmake`

```cmake
set(AIROS_SDK_ROOT "/opt/airos" CACHE PATH "airos deb install prefix")
set(AIROS_INCLUDE_DIR "${AIROS_SDK_ROOT}/include")

set(AIROS_LIB_DIRS
    "${AIROS_SDK_ROOT}/lib/cyber"
    "${AIROS_SDK_ROOT}/lib/3rd-protobuf"
    "${AIROS_SDK_ROOT}/lib/3rd-glog"
    "${AIROS_SDK_ROOT}/lib/3rd-gflags"
    "${AIROS_SDK_ROOT}/lib/3rd-fastdds-wrap"
    "${AIROS_SDK_ROOT}/lib/3rd-proj"
    "/usr/local/lib")

# libcyber.so 不能单独链接，需包含全部子库
file(GLOB_RECURSE AIROS_CYBER_LIBS "${AIROS_SDK_ROOT}/lib/cyber/*.so")
list(FILTER AIROS_CYBER_LIBS EXCLUDE REGEX
     "/examples/|/python/|/ros_bridge/|/benchmark/")

set(AIROS_3RD_LIBS
    "${AIROS_SDK_ROOT}/lib/3rd-protobuf/libprotobuf.so"
    "${AIROS_SDK_ROOT}/lib/3rd-glog/libglog.so"
    "${AIROS_SDK_ROOT}/lib/3rd-gflags/libgflags.so"
    "${AIROS_SDK_ROOT}/lib/3rd-fastdds-wrap/libfastrtps.so"
    "${AIROS_SDK_ROOT}/lib/3rd-fastdds-wrap/libfastcdr.so"
    "${AIROS_SDK_ROOT}/lib/3rd-proj/libproj.so"
    "/usr/local/lib/libbvar.so"
    "/usr/local/lib/libtcmalloc_minimal.so")

# 可执行程序：头文件 + 完整 cyber 库闭包
function(airos_link_cyber target)
  target_include_directories(${target} PRIVATE "${AIROS_INCLUDE_DIR}")
  target_link_directories(${target} PRIVATE ${AIROS_LIB_DIRS})
  target_link_libraries(${target} PRIVATE ${AIROS_CYBER_LIBS} ${AIROS_3RD_LIBS})
  target_link_options(${target} PRIVATE
      "-Wl,-rpath-link,${AIROS_SDK_ROOT}/lib/3rd-protobuf"
      "-Wl,-rpath-link,${AIROS_SDK_ROOT}/lib/3rd-fastdds-wrap")
endfunction()

# 组件 .so：仅头文件，不链接 cyber
function(airos_cyber_headers target)
  target_include_directories(${target} PRIVATE "${AIROS_INCLUDE_DIR}")
  set_target_properties(${target} PROPERTIES POSITION_INDEPENDENT_CODE ON)
  target_link_options(${target} PRIVATE "-Wl,--unresolved-symbols=ignore-all")
endfunction()
```

### 5.2 使用方式

```cmake
cmake_minimum_required(VERSION 3.16)
project(my_target CXX)
set(CMAKE_CXX_STANDARD 17)

list(APPEND CMAKE_MODULE_PATH "${CMAKE_SOURCE_DIR}/cmake")
include(AirosSdk)

# 可执行程序
add_executable(my_app src/main.cc)
airos_link_cyber(my_app)

# 组件 .so（由 mainboard 加载）
add_library(my_component SHARED src/my_component.cc)
airos_cyber_headers(my_component)
```

使用仓库源码时，需将仓库根目录加入 include 路径：

```cmake
target_include_directories(my_component PRIVATE "${CMAKE_SOURCE_DIR}")
# #include "middleware/runtime/src/air_middleware_component.h"
```

---

## 6. 约束与冲突

| 依赖 | 新 SDK | 系统 / 旧环境 | 处理方式 |
|---|---|---|---|
| cyber | `/opt/airos` 10.0.0 | `/opt/local/cyber-rt` | 文件可共存；编译和运行时不得混用 |
| protobuf | `/opt/airos/lib/3rd-protobuf` 3.14.0 | 系统 `libprotobuf23` 3.12.4 | 链接时 `/opt/airos` 路径优先；不要安装 `libprotobuf-dev` |
| glog | `/opt/airos/lib/3rd-glog` 0.4.0 | 无系统 glog | 无冲突 |
| gflags | `/opt/airos/lib/3rd-gflags` 2.2.2 | 无系统 gflags | 无冲突 |
| fastrtps | `/opt/airos/lib/3rd-fastdds-wrap` 2.14 | 旧 SDK 可能为旧版本 | 新 cyber 必须使用 2.14，不得混用 |
| bvar / gperftools | deb 安装至 `/usr/local/lib`、`/usr/local/include` | 当前镜像可能已有 | 唯一会覆盖 `/usr/local` 的依赖，安装前用 `dpkg -S` 确认 |
| proj | `/opt/airos/lib/3rd-proj` | 系统可能存在 libproj | 使用 `/opt/airos` 版本 |

常见问题：

| 现象 | 原因 | 处理 |
|---|---|---|
| `libprotobuf.so => not found` | `LD_LIBRARY_PATH` 缺少 `/opt/airos/lib/3rd-protobuf` | 使用第 2.4 节环境脚本 |
| `libfoonathan_memory-0.7.3.so => not found` | 缺少 `/opt/airos/lib/3rd-fastdds-wrap` | 加入 `LD_LIBRARY_PATH` / `-rpath-link` |
| `undefined reference to apollo::cyber::Node::Name()` | 仅链接 `-lcyber` | 使用完整 `lib/cyber/**` 闭包 |
| `fatal error: glog/logging.h` | include 路径缺少 `/opt/airos/include` | Bazel 依赖 `@cyber//:cyber_headers`；CMake 使用 `AIROS_INCLUDE_DIR` |
| `references a path outside of the execution root` | Bazel sandbox 无法访问 `/opt/airos` | `.bazelrc` 增加 `build --spawn_strategy=local` |
| `libprotobuf.so.23` 被链接 | 系统 `libprotobuf-dev` 提供了 `libprotobuf.so` | 卸载 `libprotobuf-dev`，或确保 `/opt/airos` 优先 |

路径顺序原则：

- 编译期：`/opt/airos/include` 优先于 `/usr/local/include` 和 `/usr/include`；
- 链接期：`/opt/airos/lib/3rd-*` 优先于 `/usr/lib/x86_64-linux-gnu`；
- 运行期：`/opt/airos/lib/**` 优先于 `/opt/local/cyber-rt/lib` 和 `/usr/lib/x86_64-linux-gnu`；
- 不得同时使用新旧两套 SDK。

---

## 7. 验收

1. `dpkg -l | grep airos` 显示 `airos-cyber 10.0.0`、`airos-3rd-protobuf 1.0.0`；
2. `source scripts/setup_airos_sdk.sh` 后，`ldd /opt/airos/lib/cyber/libcyber.so | grep "not found"` 无输出；
3. `bazel build --spawn_strategy=local //middleware/runtime:airosrt` 通过；
4. runtime / 原生 cyber 可执行程序编译并运行通过；
5. 组件 `.so` 可由 `mainboard -d <dag>` 加载，`Init()` 中 `ConfigFilePath()`、`NodeName()` 与 dag 配置一致；
6. 未同时将 `/opt/local/cyber-rt` 与 `/opt/airos` 加入 include 或 `LD_LIBRARY_PATH`。

---

## 8. 变更文件清单

| 文件 | 操作 |
|---|---|
| `middleware/runtime/src/air_middleware_component.h` | 修改 |
| `middleware/runtime/src/cyberrt_component.h` | 修改 |
| `middleware/runtime/BUILD` | 建议修改 |
| `third_party/local/cyber-dev.BUILD` | 新增 |
| `third_party/third_party.bzl` | 修改 |
| `.bazelrc` | 修改 |
| `scripts/setup_airos_sdk.sh` | 新增 |
| `cmake/AirosSdk.cmake` | 新增 |
| `setup.bash` | 修改旧 cyber 路径 |
