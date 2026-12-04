import {
    Avatar,
    Back,
    Bell,
    Brush,
    ChatDotRound,
    ChatDotSquare,
    ChatLineSquare,
    Check,
    CircleCheck,
    Close,
    Collection,
    CollectionTag,
    Comment,
    Compass,
    Connection,
    CopyDocument,
    Cpu,
    DataAnalysis,
    DataBoard,
    DataLine,
    Delete,
    Document,
    Download,
    Edit,
    EditPen,
    Files,
    Folder,
    FolderOpened,
    Grid,
    Histogram,
    HomeFilled,
    Key,
    Link,
    List,
    Loading,
    Lock,
    Management,
    Menu,
    Message,
    Monitor,
    Notebook,
    Odometer,
    Operation,
    Picture,
    PieChart,
    Platform,
    Plus,
    Postcard,
    PriceTag,
    Promotion,
    Reading,
    Refresh,
    RefreshLeft,
    RefreshRight,
    Search,
    Setting,
    Sort,
    Star,
    Tickets,
    Timer,
    Tools,
    TrendCharts,
    Upload,
    User,
    UserFilled,
    View,
    WarnTriangleFilled
} from '@element-plus/icons-vue'

/**
 * 常用菜单及通用操作按钮图标白名单（随首屏注册，兼容字符串形式 icon="Search" 等写法）
 */
export const COMMON_MENU_ICONS = {
    Avatar,
    Back,
    Bell,
    Brush,
    ChatDotRound,
    ChatDotSquare,
    ChatLineSquare,
    Check,
    CircleCheck,
    Close,
    Collection,
    CollectionTag,
    Comment,
    Compass,
    Connection,
    CopyDocument,
    Cpu,
    DataAnalysis,
    DataBoard,
    DataLine,
    Delete,
    Document,
    Download,
    Edit,
    EditPen,
    Files,
    Folder,
    FolderOpened,
    Grid,
    Histogram,
    HomeFilled,
    Key,
    Link,
    List,
    Loading,
    Lock,
    Management,
    Menu,
    Message,
    Monitor,
    Notebook,
    Odometer,
    Operation,
    Picture,
    PieChart,
    Platform,
    Plus,
    Postcard,
    PriceTag,
    Promotion,
    Reading,
    Refresh,
    RefreshLeft,
    RefreshRight,
    Search,
    Setting,
    Sort,
    Star,
    Tickets,
    Timer,
    Tools,
    TrendCharts,
    Upload,
    User,
    UserFilled,
    View,
    WarnTriangleFilled
}

let allIconsCache = null
let allIconsPromise = null

/**
 * 在应用启动时仅注册常用菜单图标，避免把全量 290+ 图标打进首屏
 */
export const registerCommonIcons = (app) => {
    for (const [key, component] of Object.entries(COMMON_MENU_ICONS)) {
        app.component(key, component)
    }
}

/**
 * 按需异步加载全量 Element Plus 图标（仅菜单图标选择器或命中冷门图标时触发）
 */
export const loadAllElementIcons = async () => {
    if (allIconsCache) return allIconsCache
    if (!allIconsPromise) {
        allIconsPromise = import('@element-plus/icons-vue')
            .then((mod) => {
                const map = {}
                for (const [key, comp] of Object.entries(mod)) {
                    if (key !== 'default') {
                        map[key] = comp
                    }
                }
                allIconsCache = map
                return map
            })
            .finally(() => {
                allIconsPromise = null
            })
    }
    return allIconsPromise
}
