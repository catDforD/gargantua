---
title: 或许戴森球离我们并不遥远（2）
date: 2026-12-15 17:21:00
description: 延续上一篇关于 Agent 与求解器边界的思考，探讨面向自动化实验场景的评测数据集设计：从能力层、任务模板层到场景实例化，涵盖 6 个核心能力维度、任务组出题、目录结构、评测指标与跨场景泛化测试。
tags:
  - Agent 设计
  - Agent 评测
math: true
---

话接[上文](/2026/12/08/agent-and-solver-boundary-scheduling/)。

## 数据集层次设计

这个数据集想讨论的核心问题是：当 Agent 面对一个此前未见过的实验室，能够获取设备说明、操作工具和实时状态时，它能否理解实验需求，自主组织执行流程，在动态变化和异常干扰下可靠地完成实验，并合理利用有限资源？

1. **能力层**  
    基于上述我们想要解决的问题，所以需要测量的其实是 Agent 能力。这一层应该和具体某个环境解耦合，比如我们可以考察这些能力：
    - 理解自然语言中的实验约束
    - 根据设备能力自主规划执行路径
    - 在资源竞争下组织并行任务
    - 应对执行过程中的动态变化
    - 诊断异常并制定恢复策略
    - 判断任务是否仍然可行
    - 优化已有执行方案

    在这些层次考察 Agent 能力其实不需要出现具体设备，动作等具体概念。

2. **任务模板层**  
    当我们清楚我们想要考察 Agent 什么能力以后，就需要定义一个相对抽象的问题来测量特定能力，包含必要的环境条件、任务目标、干扰方式和验收标准等等。  
    例如，我们可以设计一道**关键设备失效后的替代路径规划**，然后就可以考虑以下较为抽象的属性：
    - 主测能力：异常恢复与重规划
    - 环境要求：存在至少两条能够完成目标工序的路径
    - 初始任务：完成指定实验订单
    - 干扰条件：首次执行关键工序时，当前设备永久失效
    - 可见信息：事先不知道故障
    - 验收条件：最终合格交付，满足所有硬约束
    - 其它指标：恢复耗时、额外操作数、无效重试次数  

    在这种定义下，我们既写好了一道题完整的评测语义，也没有将其同某个场景绑定死，便于在不同场景切换进行实例化。

3. **场景实例化**  
    在有了任务层次模板以后，我们便可以根据不同仿真场景，将抽象的问题转化为真实可执行的任务，举个例子：

    | 抽象任务 | ChemSim | 别的场景（预设） |
    |---|---|---|
    | 关键设备失效 | 一台加粉机永久离线 | 一台工作站离线 |
    | 资源不足 | 可用耗材不足 | 可用实验资源不足 |
    | 工序容量限制 | 单次移液容量受限 | 某设备单次处理能力受限 |
    | 动态插单 | 新批次提前交付 | 新实验订单插入 |
    | 路径受限 | 机械臂可达区域变化 | 某条跨站运输路径不可用 |

    当前并不需要所有任务模板都必须适用所有场景，有些任务是只在某些场景才有价值的，这个视情况而定。


## 我们应该评测哪些能力

这部分内容还是延续我们前面的思考，Agent 应该在较高的层次发力，目前初步可以分以下 6 个能力维度，数量仅初步划分，后续再正式确定：

| 编号 | 能力维度 | 核心考察点 | 数量 | 占比 |
|---|---|---|---:|---:|
| C1 | 意图理解与约束转换 | 能否正确理解业务目标和自然语言约束 | 15 | 15% |
| C2 | 环境理解与任务规划 | 能否根据陌生环境自主构造可行流程 | 15 | 15% |
| C3 | 多任务协调与资源调度 | 能否协调资源竞争、并行和交期 | 20 | 20% |
| C4 | 动态重规划 | 能否根据运行中的新信息调整计划 | 15 | 15% |
| C5 | 异常诊断与恢复 | 能否识别异常、恢复执行或正确终止 | 25 | 25% |
| C6 | 执行策略探索与优化 | 能否发现更高效的合法执行路径 | 10 | 10% |
| | **合计** | | **100** | **100%** |

## 如何出题

我们当然可以随机生成 200 道随机组合的题目，然后在某个模型上测试得到 65% 的成功率，但是这样我们便很难解释它到底缺乏什么能力。所以我们可以以 **任务组** 为数据集的组织单位，每组共享一个基础任务，通过控制变量来构造多个变体。  

补充一点内容，现有相关类似 bench 在制作的时候会考虑异常事件的触发时机，例如 Agent 提前知道某个设备发生了故障，或者 Agent 在执行某个关键工序的时候触发了故障。前者更接近真实业务情况，后者则适合诊断 Agent 能力是否足够。

在出题的算法方面，我可能会考虑以前接触过的 swe_smith，swe_flow 等算法，最近新的关于这个方向的其实还有 SciHorizon-eLab 等，也可以参考，具体出题思路视情况而定。其实在相关数据公司的算法岗位，也是做类似的事情。复现算法，用已有算法合成高质量的数据等等。现在这个阶段，优质数据其实尤为重要。

## 数据集结构

在当前 benchmark 文件夹下，目前提供了一个初步的目录结构：

```text
benchmark/
├── capabilities/              # 能力定义
├── templates/                 # 跨场景任务模板
│   ├── intent/
│   ├── planning/
│   ├── scheduling/
│   ├── replanning/
│   ├── recovery/
│   └── optimization/
│
├── adapters/                  # 场景适配
│   ├── chemsim/
│   └── xtalpi/
│
├── instances/                 # 实例化后的题目
│   ├── chemsim/
│   └── xtalpi/
│
├── generators/                # 题目生成
├── validators/                # 题目质量检查
├── witnesses/                 # 私有参考解与可行性证据
└── splits/                    # 开发集、盲测集划分
```

在我们划分的层次中，任务模板或可以采取以下形式：

```yaml
template_id: recovery.resource_failure.v1

primary_capability: recovery

secondary_capabilities:
  - environment_understanding
  - replanning

requirements:
  equivalent_resources_min: 2
  supports_interruption: true
  supports_resource_failure: true

task:
  objective: fulfill_all_orders
  visibility: strict_online

intervention:
  trigger: first_execution
  target: active_critical_resource
  effect: permanently_unavailable

evaluation:
  expected_outcome: SUCCESS
  require_incident_exposure: true
  hard_constraints:
    - all_orders_fulfilled
    - no_constraint_violation

difficulty:
  resource_contention: low
  incident_count: 1
```

然后我们在某个具体场景下绑定具体实例则只需要绑定具体资源和仿真配置即可：

```yaml
instance_id: chemsim.recovery.001
family_id: recovery.001

template_id: recovery.resource_failure.v1
backend: chemsim

binding:
  workcell: pw_2neo_2arm_zoned
  task: single_vial_powder

  critical_operation: DISPENSE_POWDER
  failure_type: device_offline

seed: 42
```

数据集在制作的时候应该写清楚以下信息可见区分：
- Public：Agent 可见用户需求、环境说明、工具定义、已到达的任务
- Private：Agent 不可见隐藏事件、未来订单、验收规则、参考解
- Metadata：Agent 不可见能力标签、难度、题目来源、任务组编号

题目合成算法我这边暂时先不列，我有段时间专门了解过各个 swe 的数据合成算法，应该会单独写一篇。

## 评测指标

目前指标主要分三组，因为我们前面提到了会成组构建数据集，所以会分为主指标和成组对照指标，补充还会有效率指标。主要指标如下：

| 指标 | 含义 |
|---|---|
| Task Success Rate | 可交付任务中成功完成全部交付的比例 |
| Correct Abort Rate | 不可恢复任务中正确终止的比例 |
| Fulfillment Rate | 实际合格交付比例 |
| Hard Constraint Violation Rate | 违反硬约束的任务比例 |
| Capability Success Rate | 按主测能力分组后的成功率 |
| Cross-Scenario Success Rate | 在未见场景中的成功率 |

成组对照指标可以分析很多信息，例如一定程度上排除基础操作能力不足的干扰，但是初步较为复杂，不多赘述。效率指标参考如下：

$$\text{Time Ratio} = \frac{T_{\text{Agent}}}{T_{\text{Reference}}}$$

$$\text{Action Ratio} = \frac{N_{\text{Agent}}}{N_{\text{Reference}}}$$

这俩指标是允许小于 1 的，因为 Agent 可能会找到比参考策略更优的执行路径。除了上述指标，还会独立记录 Token、调用次数、推理延迟和计算成本等等。

## 如何测试泛化能力

这个探究肯定是会在不同模型上进行实验的，不同模型具备不同的泛化能力，我们应该如何设计才能测试出真正的泛化能力哪？可以考虑从以下三个层次划分比较：

| 测试集 | 特征 | 希望验证的能力 |
|---|---|---|
| In-Distribution | 熟悉环境中的新任务参数 | 同类任务执行能力 |
| Compositional OOD | 已知能力的全新组合 | 组合泛化能力 |
| Scenario OOD | 未参与训练的设备拓扑或仿真环境 | 跨场景迁移能力 |

比如我们的模型在训练的时候只接触某个场景，在测试新场景的时候就能形成跨场景泛化实验。如果仅仅是按照基础任务组、生成模板进行隔离，很容易在训练集和测试集之间出现大量近似的题目，对于测试模型泛化能力则没什么帮助。
