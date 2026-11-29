import { ChatMessage } from "./chat-storage";
import { ChatOfflineTurn } from "./chat-offline-storage";
import { kvGet, kvRemove, kvSet, registerDynamicPrefix } from "./kv-db";

const ONLINE_RETRY_BRANCH_PREFIX = "ai_phone_chat_online_retry_branches:";
const OFFLINE_RETRY_BRANCH_PREFIX = "ai_phone_chat_offline_retry_branches:";

registerDynamicPrefix(ONLINE_RETRY_BRANCH_PREFIX);
registerDynamicPrefix(OFFLINE_RETRY_BRANCH_PREFIX);

export type OnlineRetryBranchState = {
    // 锚点：被重试的那条消息之前「最后一条保留消息」的 ID；若从第一条开始重试则为 null
    beforeAnchorMsgId: string | null;
    // 每个分支保存从锚点往后的完整消息数组（如 [a轮消息组, b轮消息组, ...]）
    branches: ChatMessage[][];
    // 当前正在展示的分支索引（0 对应界面上的 1）
    activeIndex: number;
};

export type OfflineRetryBranchState = {
    // 锚点：被重试的那一轮之前「最后一轮保留记录」的 ID；若从第一轮开始重试则为 null
    beforeAnchorTurnId: string | null;
    // 每个分支保存从锚点往后的完整线下轮次数组
    branches: ChatOfflineTurn[][];
    // 当前正在展示的分支索引（0 对应界面上的 1）
    activeIndex: number;
};

export function loadOnlineRetryBranchState(sessionId: string): OnlineRetryBranchState | null {
    try {
        const raw = kvGet(`${ONLINE_RETRY_BRANCH_PREFIX}${sessionId}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<OnlineRetryBranchState>;
        if (! parsed || !Array.isArray(parsed.branches) || parsed.branches.length === 0) return null;
        const activeIndex = typeof parsed.activeIndex === "number"
            ? Math.max(0, Math.min(parsed.activeIndex, parsed.branches.length - 1))
            : 0;
        return {
            beforeAnchorMsgId: typeof parsed.beforeAnchorMsgId === "string" ? parsed.beforeAnchorMsgId : null,
            branches: parsed.branches,
            activeIndex,
        };
    } catch {
        return null;
    }
}

export function saveOnlineRetryBranchState(sessionId: string, state: OnlineRetryBranchState | null): void {
    const key = `${ONLINE_RETRY_BRANCH_PREFIX}${sessionId}`;
    if (!state || state.branches.length === 0) {
        kvRemove(key);
        return;
    }
    kvSet(key, JSON.stringify(state));
}

export function clearOnlineRetryBranchState(sessionId: string): void {
    kvRemove(`${ONLINE_RETRY_BRANCH_PREFIX}${sessionId}`);
}

export function loadOfflineRetryBranchState(sessionId: string): OfflineRetryBranchState | null {
    try {
        const raw = kvGet(`${OFFLINE_RETRY_BRANCH_PREFIX}${sessionId}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<OfflineRetryBranchState>;
        if (!parsed || !Array.isArray(parsed.branches) || parsed.branches.length === 0) return null;
        const activeIndex = typeof parsed.activeIndex === "number"
            ? Math.max(0, Math.min(parsed.activeIndex, parsed.branches.length - 1))
            : 0;
        return {
            beforeAnchorTurnId: typeof parsed.beforeAnchorTurnId === "string" ? parsed.beforeAnchorTurnId : null,
            branches: parsed.branches,
            activeIndex,
        };
    } catch {
        return null;
    }
}

export function saveOfflineRetryBranchState(sessionId: string, state: OfflineRetryBranchState | null): void {
    const key = `${OFFLINE_RETRY_BRANCH_PREFIX}${sessionId}`;
    if (!state || state.branches.length === 0) {
        kvRemove(key);
        return;
    }
    kvSet(key, JSON.stringify(state));
}

export function clearOfflineRetryBranchState(sessionId: string): void {
    kvRemove(`${OFFLINE_RETRY_BRANCH_PREFIX}${sessionId}`);
}
