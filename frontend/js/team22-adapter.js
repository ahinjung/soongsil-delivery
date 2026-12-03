(function () {
    const API = "http://localhost:3000/api/posts";
    const GROUP_CATEGORIES = ["생필품", "식료품", "문구", "생수/음료", "기타 잡화"];

    function timeToIso(timeStr, createdAt) {
        if (!timeStr) return null;
        const parts = String(timeStr).split(":");
        const base = createdAt ? new Date(createdAt) : new Date();
        base.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
        return base.toISOString();
    }

    function inferPostType(p) {
        if (p && (p.type === "delivery" || p.type === "group")) {
            return p.type;
        }
        if (p && GROUP_CATEGORIES.includes(p.category)) {
            return "group";
        }
        return "delivery";
    }

    function adaptPost(p) {
        const postType = inferPostType(p);
        const deadlineIso = timeToIso(p.deadlineTime, p.createdAt);
        const isPastDeadline = deadlineIso && Date.now() > new Date(deadlineIso).getTime();
        const participants = Array.isArray(p.participants) ? p.participants : [];
        const enrolledCount = Array.isArray(p.participantIds)
            ? p.participantIds.length
            : participants.length + (p.organizer || p.creatorId ? 1 : 0);
        const isFull = Number(p.maxParticipants) > 0 && enrolledCount >= Number(p.maxParticipants);
        const isClosed = p.status !== "모집 중" || Boolean(isPastDeadline) || isFull;

        return {
            id: p.id,
            postType: postType,
            type: postType === "group" ? "공동구매" : "배달",
            title: p.title,
            category: p.category,
            organizer: p.organizer || {},
            participants: participants,
            maxParticipants: p.maxParticipants,
            pickupPlace: p.location,
            orderAt: timeToIso(p.orderTime, p.createdAt),
            deadline: deadlineIso,
            settlementMethod: p.settlementType === "individual"
                ? (postType === "group" ? "개인 품목별 정산" : "개인 메뉴별 정산")
                : "1/N",
            joinMethod: p.approvalType === "instant" ? "instant" : "approval",
            status: isClosed ? "closed" : "open"
        };
    }

    window.Team22Adapter = {
        getCurrentUser: async function () {
            if (typeof Auth === "undefined") {
                console.warn("Auth를 찾을 수 없습니다. auth.js가 먼저 로드되는지 확인하세요.");
                return null;
            }
            const result = await Auth.getCurrentUser();
            return result && result.user ? result.user : result;
        },

        getPostById: async function (id) {
            const response = await fetch(API + "/" + encodeURIComponent(id));
            if (response.status === 404) return null;
            if (!response.ok) throw new Error("HTTP " + response.status);

            const p = await response.json();
            return adaptPost(p);
        },

        joinPost: async function (id) {
            const result = await Auth.request("/posts/" + encodeURIComponent(id) + "/join", "POST");
            return {
                ...result,
                post: result.post ? adaptPost(result.post) : null
            };
        },

        cancelJoin: async function (id) {
            const result = await Auth.request("/posts/" + encodeURIComponent(id) + "/join", "DELETE");
            return {
                ...result,
                post: result.post ? adaptPost(result.post) : null
            };
        },

        approveParticipant: async function (id, userId) {
            const result = await Auth.request(
                "/posts/" + encodeURIComponent(id) + "/participants/" + encodeURIComponent(userId),
                "PATCH"
            );
            return {
                ...result,
                post: result.post ? adaptPost(result.post) : null
            };
        }
    };
})();
