import { useMemo } from 'react';
import { useData } from '../../../DatasContext';

/** Pending friend requests (loaded + live), one per sender. */
export function useFriendRequests() {
    const { Notifs, FriendReq } = useData();
    return useMemo(() => {
        const combined = [...(Array.isArray(Notifs) ? Notifs : [])];
        if (FriendReq?.senderName) {
            combined.unshift(FriendReq);
        }
        const seen = new Set();
        return combined.filter((item) => {
            const name = item?.username || item?.senderName;
            if (!name || seen.has(name)) return false;
            seen.add(name);
            return true;
        });
    }, [Notifs, FriendReq]);
}
