// Seed content for the public demo build (VITE_PUBLIC_DEMO=true).
// Every node's evidence sentence is part of the segment it was "extracted" from, so the
// review queue, node detail and resource preview all quote the same course text.

export type SeedNodeType = '概念' | '算法' | '模型' | '应用' | '章节'
export type SeedRelationType = '包含关系' | '前置关系' | '相关关系' | '应用关系'

export type SeedNode = {
  name: string
  type: SeedNodeType
  description: string
  keywords: string[]
  evidence: string
}

export type SeedSegment = {
  title: string
  lead: string
  nodes: SeedNode[]
}

export type SeedRelation = [source: string, target: string, type: SeedRelationType, confidence?: number]

export type SeedCandidate = SeedNode & { confidence: number; segment: string }

export type SeedRejectedCandidate = SeedCandidate & { reviewNote: string }

export type SeedResource = {
  filename: string
  fileType: 'pdf' | 'docx' | 'txt'
  fileSize: number
  createdAt: string
  /** Chapter node the segments of this resource belong to, keyed by segment title. */
  chapters: { chapter: SeedNode; segments: SeedSegment[] }[]
  /** Relations among the resource's own nodes and the rest of the course. */
  relations: SeedRelation[]
  /** `reviewed`: extraction ran and the knowledge is in the graph. `fresh`: never extracted. */
  state: 'reviewed' | 'fresh'
  extractedAt?: string
  pendingNodes?: SeedCandidate[]
  pendingRelations?: SeedRelation[]
  rejectedNodes?: SeedRejectedCandidate[]
}

export type SeedCourse = {
  name: string
  code: string
  description: string
  createdAt: string
  resources: SeedResource[]
}

const chapter = (name: string, description: string): SeedNode => ({
  name,
  type: '章节',
  description,
  keywords: [],
  evidence: description,
})

const node = (
  name: string,
  type: SeedNodeType,
  keywords: string[],
  description: string,
  evidence: string,
): SeedNode => ({ name, type, keywords, description, evidence })

const contains = (chapterNode: SeedNode, segments: SeedSegment[]): SeedRelation[] =>
  segments.flatMap((segment) => segment.nodes.map((item): SeedRelation => [chapterNode.name, item.name, '包含关系', 0.96]))

/* ---------------------------------------------------------------- 计算机网络 */

const netCh1 = chapter('第1章 计算机网络概述', '本章介绍计算机网络的组成、协议与分层思想，以及衡量网络性能的主要指标。')
const netCh1Segments: SeedSegment[] = [
  {
    title: '1.1 协议与分层',
    lead: '网络中的计算机要互相通信，必须事先约定好通信的规则。',
    nodes: [
      node('协议', '概念', ['协议', '规则', '报文格式'], '通信双方为完成数据交换而共同遵守的规则集合。', '协议是通信双方为完成数据交换而遵守的规则集合，规定了报文的格式、顺序以及收到报文后应采取的动作。'),
      node('分层体系结构', '概念', ['分层', '服务', '接口'], '把网络功能划分为若干层，每层使用下层服务并为上层提供服务。', '为降低设计复杂度，网络功能被划分为若干层次，每一层只使用下层提供的服务，并向上层提供服务。'),
      node('OSI 参考模型', '模型', ['OSI', '七层模型'], '国际标准化组织提出的七层网络体系结构参考模型。', 'OSI 参考模型把网络划分为物理层、数据链路层、网络层、传输层、会话层、表示层和应用层七层。'),
      node('TCP/IP 模型', '模型', ['TCP/IP', '四层模型', '因特网'], '因特网实际采用的四层体系结构。', 'TCP/IP 模型是因特网实际采用的体系结构，通常描述为网络接口层、网际层、传输层和应用层四层。'),
    ],
  },
  {
    title: '1.2 性能指标',
    lead: '评价一个网络的好坏，需要用几项可以量化的指标。',
    nodes: [
      node('带宽', '概念', ['带宽', '速率', 'bit/s'], '链路能够传送数据的最高速率。', '带宽原指信号具有的频带宽度，在计算机网络中常用来表示链路能够传送数据的最高速率。'),
      node('时延', '概念', ['时延', '传播时延', '排队时延'], '数据从网络一端传送到另一端所需的时间。', '时延由发送时延、传播时延、处理时延和排队时延四部分组成。'),
      node('吞吐量', '概念', ['吞吐量', '瓶颈'], '单位时间内实际通过网络或接口的数据量。', '吞吐量表示单位时间内实际通过某个网络或接口的数据量，受链路带宽和瓶颈节点的限制。'),
    ],
  },
]

const netCh2 = chapter('第2章 物理层', '本章讨论如何在传输媒体上透明地传送比特流，以及信道传输速率的理论上限。')
const netCh2Segments: SeedSegment[] = [
  {
    title: '2.1 信道与传输速率',
    lead: '物理层关心的是比特如何变成信号，在信道上跑得多快。',
    nodes: [
      node('信道复用', '概念', ['复用', '频分复用', '时分复用'], '让多路信号共享同一条物理信道的技术。', '信道复用技术让多路信号共享同一条物理信道，常见方式有频分复用、时分复用和码分复用。'),
      node('奈奎斯特定理', '概念', ['奈氏准则', '码元速率'], '理想低通信道中码元传输速率的上限。', '奈奎斯特定理指出，在理想低通信道中，码元传输速率的上限是信道带宽的两倍。'),
      node('香农公式', '概念', ['香农', '信噪比', '信道容量'], '有噪声信道的极限信息传输速率。', '香农公式给出了有噪声信道的极限信息传输速率，它取决于信道带宽和信噪比。'),
    ],
  },
]

const netCh3 = chapter('第3章 数据链路层', '本章介绍帧的封装、差错检测，以及以太网中的介质访问控制与交换。')
const netCh3Segments: SeedSegment[] = [
  {
    title: '3.1 帧与差错检测',
    lead: '数据链路层在一段链路上可靠地传送数据单元。',
    nodes: [
      node('帧', '概念', ['帧', '封装成帧', '帧定界'], '数据链路层的协议数据单元。', '数据链路层把网络层交下来的数据封装成帧，在帧的首部和尾部加上控制信息以确定帧的边界。'),
      node('CRC 循环冗余校验', '算法', ['CRC', '帧检验序列', '生成多项式'], '基于多项式除法的差错检测方法。', '循环冗余校验在发送端按生成多项式计算余数作为帧检验序列，接收端用同一多项式除以收到的数据来判断是否出错。'),
    ],
  },
  {
    title: '3.2 以太网与交换',
    lead: '局域网中最常见的是以太网，它的寻址和访问控制都在这一层完成。',
    nodes: [
      node('MAC 地址', '概念', ['MAC', '硬件地址', '48 位'], '固化在网络适配器中的硬件地址。', 'MAC 地址是固化在网络适配器中的 48 位硬件地址，用于在同一局域网内标识主机。'),
      node('CSMA/CD', '算法', ['CSMA/CD', '冲突检测', '退避'], '载波监听多点接入/碰撞检测协议。', 'CSMA/CD 协议要求站点先听后发、边发边听，一旦检测到冲突就立即停止发送，并按截断二进制指数退避算法等待重传。'),
      node('以太网', '应用', ['以太网', '局域网'], '目前最广泛使用的局域网技术。', '以太网是目前最广泛使用的局域网技术，早期的共享式以太网使用 CSMA/CD 协议协调对总线的访问。'),
      node('交换机', '应用', ['交换机', '交换表', '自学习'], '依据 MAC 地址转发帧的链路层设备。', '以太网交换机依据帧的目的 MAC 地址转发帧，并通过自学习逐步建立交换表。'),
    ],
  },
]

const netCh4 = chapter('第4章 网络层', '本章介绍 IP 协议与编址、地址解析，以及路由器如何为分组选择路径。')
const netCh4Segments: SeedSegment[] = [
  {
    title: '4.1 IP 协议与编址',
    lead: '网络层负责把分组从源主机送到目的主机，中间可能经过许多路由器。',
    nodes: [
      node('IP 协议', '概念', ['IP', '数据报', '尽最大努力交付'], '提供无连接数据报服务的网络层协议。', 'IP 协议提供无连接、尽最大努力交付的数据报服务，不保证分组可靠、按序到达。'),
      node('IP 地址', '概念', ['IPv4', '网络号', '主机号'], '标识因特网上主机接口的 32 位地址。', 'IPv4 地址长度为 32 位，由网络号和主机号两部分组成。'),
      node('子网划分', '概念', ['子网', '子网掩码', 'CIDR'], '从主机号借位作为子网号的编址方法。', '子网划分从主机号中借用若干位作为子网号，并用子网掩码标识网络部分的长度。'),
      node('ARP 协议', '概念', ['ARP', '地址解析'], '把 IP 地址解析为 MAC 地址的协议。', 'ARP 协议用于在同一局域网内根据 IP 地址解析出对应的 MAC 地址。'),
      node('ICMP 协议', '概念', ['ICMP', 'ping', 'traceroute'], '报告差错和传递控制信息的协议。', 'ICMP 协议用于报告差错和传递控制信息，ping 和 traceroute 都基于 ICMP 实现。'),
      node('NAT 网络地址转换', '应用', ['NAT', '私有地址'], '在专用网络与因特网边界转换地址的技术。', 'NAT 在专用网络与因特网的边界把内部私有地址转换为全球地址，缓解了 IPv4 地址不足的问题。'),
    ],
  },
  {
    title: '4.2 路由选择',
    lead: '路由器要知道分组下一步该往哪里走，这就是路由选择要解决的问题。',
    nodes: [
      node('路由选择', '概念', ['路由', '路由表', '下一跳'], '为分组确定下一跳的过程。', '路由选择是路由器根据目的网络地址，为分组确定下一跳的过程，其结果保存在路由表中。'),
      node('距离向量算法', '算法', ['距离向量', 'Bellman-Ford'], '与相邻路由器交换距离信息的路由算法。', '距离向量算法中，每个路由器周期性地与相邻路由器交换到各目的网络的距离，并据此更新自己的路由表。'),
      node('链路状态算法', '算法', ['链路状态', '全网拓扑'], '基于全网拓扑计算最短路径的路由算法。', '链路状态算法让每个路由器获得全网拓扑，再用 Dijkstra 算法计算到各目的网络的最短路径。'),
      node('Dijkstra 最短路径算法', '算法', ['Dijkstra', '最短路径'], '单源最短路径的贪心算法。', 'Dijkstra 算法从源点出发，每次选出当前距离最小的未确定节点，并用它更新其余节点的距离。'),
    ],
  },
]

const netCh5 = chapter('第5章 传输层', '本章介绍端到端的进程通信、UDP 与 TCP，以及 TCP 的可靠传输、流量控制和拥塞控制。')
const netCh5Segments: SeedSegment[] = [
  {
    title: '5.1 传输层与 UDP',
    lead: '网络层把分组送到主机，传输层再把数据交给主机上的某个进程。',
    nodes: [
      node('端口', '概念', ['端口号', '复用', '分用'], '标识主机中应用进程的 16 位编号。', '传输层用 16 位端口号标识主机中的应用进程，实现复用与分用。'),
      node('UDP 协议', '概念', ['UDP', '无连接', '用户数据报'], '无连接、开销小的传输层协议。', 'UDP 是无连接的传输协议，首部只有 8 个字节，不提供可靠交付，但开销小、时延低。'),
      node('TCP 协议', '概念', ['TCP', '面向连接', '字节流'], '面向连接、提供可靠字节流的传输层协议。', 'TCP 是面向连接的传输协议，提供可靠、有序、全双工的字节流服务。'),
    ],
  },
  {
    title: '5.2 TCP 连接管理与可靠传输',
    lead: 'TCP 先建立连接再传数据，并用一系列机制保证数据可靠到达。',
    nodes: [
      node('三次握手', '算法', ['三次握手', 'SYN', '连接建立'], 'TCP 建立连接的过程。', 'TCP 通过三次握手建立连接，双方借此确认彼此的收发能力并同步初始序号。'),
      node('可靠传输', '概念', ['可靠传输', '确认', '超时重传'], '保证数据无差错、不丢失、不重复且按序到达。', '可靠传输依靠序号、确认、超时重传等机制，保证接收方收到的数据无差错、不丢失、不重复且按序。'),
      node('滑动窗口', '算法', ['滑动窗口', '发送窗口'], '允许连续发送多个报文段的机制。', '滑动窗口允许发送方在未收到确认前连续发送窗口内的多个报文段，从而提高信道利用率。'),
    ],
  },
  {
    title: '5.3 流量控制与拥塞控制',
    lead: '发送得太快，接收方和网络都会吃不消，TCP 分别用两套机制应对。',
    nodes: [
      node('流量控制', '概念', ['流量控制', '接收窗口'], '让发送速率匹配接收方的接收能力。', '流量控制让发送方的发送速率不超过接收方的接收能力，TCP 通过接收窗口字段实现。'),
      node('拥塞控制', '概念', ['拥塞控制', '拥塞窗口'], '防止过多数据注入网络导致过载。', '拥塞控制防止过多数据注入网络、使路由器或链路过载，是一个全局性的过程。'),
      node('慢启动', '算法', ['慢启动', '慢启动门限'], '拥塞窗口按指数增长的起始阶段。', '慢启动阶段，拥塞窗口从一个较小的值开始，每经过一个往返时延就加倍，直到达到慢启动门限。'),
      node('拥塞避免', '算法', ['拥塞避免', '加法增大'], '拥塞窗口按线性增长的阶段。', '进入拥塞避免阶段后，拥塞窗口每经过一个往返时延只增加一个最大报文段长度。'),
    ],
  },
]

const netCh6 = chapter('第6章 应用层', '本章介绍域名系统、万维网与 HTTP，以及应用程序使用网络的编程接口。')
const netCh6Segments: SeedSegment[] = [
  {
    title: '6.1 域名系统 DNS',
    lead: '人更习惯记名字，机器只认地址，两者之间需要一个翻译。',
    nodes: [
      node('DNS 域名系统', '应用', ['DNS', '域名解析', '递归查询'], '把域名解析为 IP 地址的分布式系统。', 'DNS 把便于记忆的域名解析为 IP 地址，采用层次化的域名服务器体系，并支持递归和迭代两种查询方式。'),
    ],
  },
  {
    title: '6.2 万维网与 HTTP',
    lead: '浏览网页时，浏览器和服务器之间说的是 HTTP。',
    nodes: [
      node('HTTP 协议', '应用', ['HTTP', '请求', '响应', '无状态'], '万维网的应用层协议。', 'HTTP 是万维网的应用层协议，基于请求—响应模式工作，本身是无状态的。'),
      node('Cookie', '概念', ['Cookie', '会话', '状态'], '服务器在客户端保存的少量状态信息。', '由于 HTTP 无状态，服务器借助 Cookie 在客户端保存少量信息，以便识别同一用户的多次请求。'),
      node('HTTPS', '应用', ['HTTPS', 'TLS', '加密'], '在 TLS 之上运行的安全 HTTP。', 'HTTPS 在 HTTP 与 TCP 之间加入 TLS 安全层，对传输内容进行加密并验证服务器身份。'),
    ],
  },
  {
    title: '6.3 网络编程接口',
    lead: '应用程序并不直接操作协议，而是通过操作系统提供的接口使用网络。',
    nodes: [
      node('套接字', '概念', ['Socket', '套接字', '通信端点'], '应用程序与传输层之间的编程接口。', '套接字是应用程序与传输层之间的编程接口，由 IP 地址和端口号共同标识一个通信端点。'),
    ],
  },
]

const networks: SeedCourse = {
  name: '计算机网络',
  code: 'CS-305',
  description: '本科专业核心课。从物理层到应用层，按自底向上的顺序讲解因特网的工作原理。',
  createdAt: '2026-09-01T09:00:00Z',
  resources: [
    {
      filename: '计算机网络讲义 第1–3章.pdf',
      fileType: 'pdf',
      fileSize: 3_482_116,
      createdAt: '2026-09-02T10:12:00Z',
      extractedAt: '2026-09-02T10:15:00Z',
      state: 'reviewed',
      chapters: [
        { chapter: netCh1, segments: netCh1Segments },
        { chapter: netCh2, segments: netCh2Segments },
        { chapter: netCh3, segments: netCh3Segments },
      ],
      relations: [
        ...contains(netCh1, netCh1Segments),
        ...contains(netCh2, netCh2Segments),
        ...contains(netCh3, netCh3Segments),
        ['协议', '分层体系结构', '前置关系', 0.91],
        ['分层体系结构', 'OSI 参考模型', '前置关系', 0.93],
        ['分层体系结构', 'TCP/IP 模型', '前置关系', 0.92],
        ['OSI 参考模型', 'TCP/IP 模型', '相关关系', 0.88],
        ['带宽', '吞吐量', '前置关系', 0.84],
        ['时延', '吞吐量', '相关关系', 0.79],
        ['带宽', '奈奎斯特定理', '前置关系', 0.82],
        ['奈奎斯特定理', '香农公式', '前置关系', 0.86],
        ['帧', 'CRC 循环冗余校验', '前置关系', 0.9],
        ['帧', 'MAC 地址', '前置关系', 0.8],
        ['MAC 地址', '交换机', '前置关系', 0.87],
        ['CSMA/CD', '以太网', '应用关系', 0.89],
        ['信道复用', 'CSMA/CD', '相关关系', 0.71],
      ],
    },
    {
      filename: '第4–5章 网络层与传输层.pdf',
      fileType: 'pdf',
      fileSize: 8_903_552,
      createdAt: '2026-09-16T14:40:00Z',
      extractedAt: '2026-09-16T14:44:00Z',
      state: 'reviewed',
      chapters: [
        { chapter: netCh4, segments: netCh4Segments },
        { chapter: netCh5, segments: netCh5Segments },
      ],
      relations: [
        ...contains(netCh4, netCh4Segments),
        ...contains(netCh5, netCh5Segments),
        ['TCP/IP 模型', 'IP 协议', '前置关系', 0.85],
        ['IP 协议', 'IP 地址', '前置关系', 0.92],
        ['IP 地址', '子网划分', '前置关系', 0.94],
        ['IP 地址', 'ARP 协议', '前置关系', 0.9],
        ['MAC 地址', 'ARP 协议', '前置关系', 0.88],
        ['IP 协议', 'ICMP 协议', '前置关系', 0.83],
        ['子网划分', 'NAT 网络地址转换', '应用关系', 0.77],
        ['路由选择', '距离向量算法', '前置关系', 0.9],
        ['路由选择', '链路状态算法', '前置关系', 0.9],
        ['Dijkstra 最短路径算法', '链路状态算法', '应用关系', 0.93],
        ['IP 地址', '路由选择', '前置关系', 0.81],
        ['端口', 'UDP 协议', '前置关系', 0.87],
        ['端口', 'TCP 协议', '前置关系', 0.87],
        ['IP 协议', 'TCP 协议', '前置关系', 0.86],
        ['UDP 协议', 'TCP 协议', '相关关系', 0.9],
        ['TCP 协议', '三次握手', '前置关系', 0.92],
        ['可靠传输', 'TCP 协议', '应用关系', 0.85],
        ['可靠传输', '滑动窗口', '前置关系', 0.88],
        ['滑动窗口', '流量控制', '前置关系', 0.9],
        ['TCP 协议', '拥塞控制', '前置关系', 0.89],
        ['流量控制', '拥塞控制', '相关关系', 0.86],
        ['拥塞控制', '慢启动', '前置关系', 0.91],
        ['慢启动', '拥塞避免', '前置关系', 0.9],
      ],
      pendingNodes: [
        { ...node('快重传', '算法', ['快重传', '重复确认'], '收到三个重复确认后立即重传。', '发送方一旦连续收到三个重复确认，就立即重传对方尚未收到的报文段，而不必等待重传计时器到期。'), confidence: 0.88, segment: '5.3 流量控制与拥塞控制' },
        { ...node('快恢复', '算法', ['快恢复'], '快重传后直接进入拥塞避免。', '快恢复把慢启动门限和拥塞窗口都设为当前拥塞窗口的一半，然后直接执行拥塞避免算法。'), confidence: 0.84, segment: '5.3 流量控制与拥塞控制' },
        { ...node('四次挥手', '算法', ['四次挥手', 'FIN', 'TIME-WAIT'], 'TCP 释放连接的过程。', 'TCP 释放连接需要四次挥手，主动关闭的一方在最后还要等待 2MSL 时间。'), confidence: 0.81, segment: '5.2 TCP 连接管理与可靠传输' },
        { ...node('RIP 协议', '应用', ['RIP', '跳数'], '基于距离向量的内部网关协议。', 'RIP 是基于距离向量算法的内部网关协议，规定路径的最大跳数为 15。'), confidence: 0.76, segment: '4.2 路由选择' },
        { ...node('OSPF 协议', '应用', ['OSPF', '自治系统'], '基于链路状态的内部网关协议。', 'OSPF 是基于链路状态算法的内部网关协议，适用于规模较大的自治系统。'), confidence: 0.79, segment: '4.2 路由选择' },
        { ...node('本章小结', '概念', [], '', '本章小结'), confidence: 0.32, segment: '5.3 流量控制与拥塞控制' },
      ],
      pendingRelations: [
        ['拥塞控制', '快重传', '包含关系', 0.83],
        ['拥塞控制', '快恢复', '包含关系', 0.8],
        ['快重传', '快恢复', '前置关系', 0.69],
        ['三次握手', '四次挥手', '相关关系', 0.74],
        ['距离向量算法', 'RIP 协议', '应用关系', 0.86],
        ['链路状态算法', 'OSPF 协议', '应用关系', 0.87],
      ],
      rejectedNodes: [
        { ...node('图 4-12', '概念', [], '', '图 4-12 子网划分示意'), confidence: 0.21, segment: '4.1 IP 协议与编址', reviewNote: '图表编号，不是知识点。' },
      ],
    },
    {
      filename: '第6章 应用层.pdf',
      fileType: 'pdf',
      fileSize: 2_116_430,
      createdAt: '2026-10-08T08:30:00Z',
      state: 'fresh',
      chapters: [{ chapter: netCh6, segments: netCh6Segments }],
      relations: [
        ...contains(netCh6, netCh6Segments),
        ['UDP 协议', 'DNS 域名系统', '应用关系', 0.82],
        ['IP 地址', 'DNS 域名系统', '相关关系', 0.72],
        ['TCP 协议', 'HTTP 协议', '应用关系', 0.9],
        ['HTTP 协议', 'HTTPS', '前置关系', 0.85],
        ['HTTP 协议', 'Cookie', '相关关系', 0.78],
        ['端口', '套接字', '前置关系', 0.8],
        ['TCP 协议', '套接字', '相关关系', 0.7],
      ],
    },
  ],
}

/* ---------------------------------------------------------------- 数据结构 */

const dsCh2 = chapter('第2章 线性表', '本章介绍线性表的逻辑结构及顺序、链式两种存储实现，以及受限的线性表栈和队列。')
const dsCh2Segments: SeedSegment[] = [
  {
    title: '2.1 线性表的存储',
    lead: '同一种逻辑结构，可以有不同的存储方式。',
    nodes: [
      node('线性表', '概念', ['线性表', '前驱', '后继'], '具有相同类型的 n 个数据元素的有限序列。', '线性表是由 n 个相同类型数据元素组成的有限序列，除首尾元素外，每个元素有且仅有一个前驱和一个后继。'),
      node('顺序表', '模型', ['顺序存储', '随机存取'], '用连续存储单元依次存放元素的线性表。', '顺序表用一组地址连续的存储单元依次存放线性表的元素，支持按下标随机存取。'),
      node('链表', '模型', ['链式存储', '指针', '结点'], '用指针把结点串联起来的线性表。', '链表中的结点通过指针相连，插入和删除只需修改指针，但不能随机存取。'),
    ],
  },
  {
    title: '2.2 栈与队列',
    lead: '只允许在端点进行插入和删除的线性表，在算法中用得极多。',
    nodes: [
      node('栈', '模型', ['栈', '后进先出', 'LIFO'], '只能在一端插入和删除的线性表。', '栈是只允许在栈顶进行插入和删除的线性表，具有后进先出的特点。'),
      node('队列', '模型', ['队列', '先进先出', 'FIFO'], '在一端插入、另一端删除的线性表。', '队列只允许在队尾插入、在队头删除，具有先进先出的特点。'),
    ],
  },
]

const dsCh5 = chapter('第5章 树与图', '本章介绍二叉树及其遍历、二叉搜索树与堆，以及图的两种基本遍历方法。')
const dsCh5Segments: SeedSegment[] = [
  {
    title: '5.1 二叉树',
    lead: '树形结构能自然地表达层次关系。',
    nodes: [
      node('二叉树', '模型', ['二叉树', '左子树', '右子树'], '每个结点至多有两棵子树的树。', '二叉树中每个结点至多有两棵子树，并且子树有左右之分，次序不能颠倒。'),
      node('二叉树遍历', '算法', ['先序', '中序', '后序', '遍历'], '按某种次序访问二叉树的每个结点。', '二叉树的遍历按访问根结点的时机分为先序、中序和后序三种，每个结点恰好被访问一次。'),
      node('二叉搜索树', '模型', ['BST', '二叉排序树'], '左小右大的有序二叉树。', '二叉搜索树中，任一结点左子树上的关键字都小于它，右子树上的关键字都大于它，中序遍历得到有序序列。'),
      node('堆', '模型', ['堆', '大根堆', '小根堆'], '满足堆序性质的完全二叉树。', '堆是一棵完全二叉树，大根堆中每个结点的值都不小于其孩子结点的值。'),
      node('堆排序', '算法', ['堆排序', '建堆'], '利用堆选出最大元素的排序算法。', '堆排序先把序列建成大根堆，再反复把堆顶元素与末尾交换并调整剩余元素，时间复杂度为 O(n log n)。'),
    ],
  },
  {
    title: '5.2 图的遍历',
    lead: '图比树更一般，遍历时要防止重复访问。',
    nodes: [
      node('图', '模型', ['图', '顶点', '边', '邻接表'], '由顶点集合和边集合组成的结构。', '图由顶点集合和顶点之间的边集合组成，常用邻接矩阵或邻接表存储。'),
      node('广度优先搜索', '算法', ['BFS', '广度优先'], '借助队列逐层访问图的遍历方法。', '广度优先搜索借助队列，从起点出发逐层访问距离由近及远的顶点。'),
      node('深度优先搜索', '算法', ['DFS', '深度优先', '回溯'], '借助栈或递归尽量深入的遍历方法。', '深度优先搜索借助栈或递归，沿一条路径尽量深入，走不通时再回溯。'),
    ],
  },
]

const dataStructures: SeedCourse = {
  name: '数据结构',
  code: 'CS-201',
  description: '线性表、树与图的逻辑结构、存储实现和常用算法。',
  createdAt: '2026-09-03T09:00:00Z',
  resources: [
    {
      filename: '数据结构 课堂笔记.docx',
      fileType: 'docx',
      fileSize: 1_204_880,
      createdAt: '2026-09-05T19:20:00Z',
      extractedAt: '2026-09-05T19:22:00Z',
      state: 'reviewed',
      chapters: [
        { chapter: dsCh2, segments: dsCh2Segments },
        { chapter: dsCh5, segments: dsCh5Segments },
      ],
      relations: [
        ...contains(dsCh2, dsCh2Segments),
        ...contains(dsCh5, dsCh5Segments),
        ['线性表', '顺序表', '前置关系', 0.93],
        ['线性表', '链表', '前置关系', 0.93],
        ['顺序表', '链表', '相关关系', 0.88],
        ['线性表', '栈', '前置关系', 0.9],
        ['线性表', '队列', '前置关系', 0.9],
        ['二叉树', '二叉树遍历', '前置关系', 0.94],
        ['二叉树遍历', '二叉搜索树', '前置关系', 0.82],
        ['二叉树', '堆', '前置关系', 0.86],
        ['堆', '堆排序', '应用关系', 0.92],
        ['图', '广度优先搜索', '前置关系', 0.9],
        ['图', '深度优先搜索', '前置关系', 0.9],
        ['队列', '广度优先搜索', '应用关系', 0.87],
        ['栈', '深度优先搜索', '应用关系', 0.85],
        ['广度优先搜索', '深度优先搜索', '相关关系', 0.83],
      ],
    },
  ],
}

const operatingSystems: SeedCourse = {
  name: '操作系统',
  code: 'CS-306',
  description: '下学期开课，资料还没有上传。',
  createdAt: '2026-10-12T09:00:00Z',
  resources: [],
}

export const seedCourses: SeedCourse[] = [networks, dataStructures, operatingSystems]

export const seedUsers = [
  { username: 'demo', email: 'demo@kg.theoryu.me', role: 'admin', is_active: true, created_at: '2026-09-01T08:00:00Z' },
  { username: 'lin_teacher', email: 'lin@example.edu', role: 'admin', is_active: true, created_at: '2026-09-01T08:30:00Z' },
  { username: 'chen_yu', email: 'chenyu@example.edu', role: 'user', is_active: true, created_at: '2026-09-04T12:10:00Z' },
  { username: 'wang_ran', email: 'wangran@example.edu', role: 'user', is_active: true, created_at: '2026-09-07T21:45:00Z' },
  { username: 'zhou_xin', email: 'zhouxin@example.edu', role: 'user', is_active: false, created_at: '2026-09-20T16:02:00Z' },
] as const
