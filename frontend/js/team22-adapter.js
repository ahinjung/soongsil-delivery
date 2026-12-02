(function () {
    const API = "http://localhost:3000/api/posts";

    function timeToIso(timeStr, createdAt) {
        if (!timeStr) return null;
        const parts = String(timeStr).split(":");
        const base = createdAt ? new Date(createdAt) : new Date();
        base.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
        return base.toISOString();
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
            const deadlineIso = timeToIso(p.deadlineTime, p.createdAt);
            const isPastDeadline = deadlineIso && Date.now() > new Date(deadlineIso).getTime();
            const isClosed = p.status !== "모집 중" || Boolean(isPastDeadline);

            return {
                id: p.id,
                title: p.title,
                category: p.category,
                organizer: p.organizer || {},
                participants: Array.isArray(p.participants) ? p.participants : [],
                maxParticipants: p.maxParticipants,
                pickupPlace: p.location,
                orderAt: timeToIso(p.orderTime, p.createdAt),
                deadline: deadlineIso,
                settlementMethod: p.settlementType === "individual" ? "개인 메뉴별 정산" : "1/N",
                joinMethod: p.approvalType === "instant" ? "instant" : "approval",
                status: isClosed ? "closed" : "open"
            };
        }
    };
})();
