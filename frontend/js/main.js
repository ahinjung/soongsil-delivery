document.addEventListener("DOMContentLoaded", function () {
    const deliveryPage = document.querySelector("#delivery-page");
    const groupPage = document.querySelector("#group-page");

    const deliveryButton = document.querySelector(".div-2 .view");
    const groupButton = document.querySelector(".div-2 .do-something-wrapper");

    const headerLine = document.querySelector(".header-2");
    const logo = document.querySelector(".text-wrapper-7");
    const headerLinks = document.querySelectorAll(".header .text-wrapper-8");
    const createPostLink = document.querySelector("#createPostLink");
    const accountButton = document.querySelector(".style-filled");
    const accountText = document.querySelector(".do-something-7");

    function showPage(type) {
        const isDelivery = type === "delivery";
        const color = isDelivery ? "#ffb238" : "#52b788";

        deliveryPage.style.display = isDelivery ? "block" : "none";
        groupPage.style.display = isDelivery ? "none" : "block";

        if (createPostLink) {
            createPostLink.href = "create_post.html?type=" + (isDelivery ? "delivery" : "group");
        }

        deliveryButton.style.backgroundColor = isDelivery ? color : "transparent";
        deliveryButton.style.borderColor = color;
        deliveryButton.querySelector(".do-something").style.color =
            isDelivery ? "#ffffff" : color;

        groupButton.style.backgroundColor = isDelivery ? "transparent" : color;
        groupButton.style.borderColor = color;
        groupButton.querySelector(".do-something-2").style.color =
            isDelivery ? color : "#ffffff";

        headerLine.style.borderBottomColor = color;
        logo.style.color = color;

        headerLinks.forEach(function (link) {
            link.style.color = color;
        });

        accountButton.style.backgroundColor = color;
        accountButton.style.borderColor = color;
        accountText.style.color = "#ffffff";

        document.querySelectorAll(".dropdown-button .rectangle").forEach(function (item) {
            item.style.borderColor = color;
        });

        document.querySelectorAll(".dropdown-button .text-wrapper-2, .dropdown-button .text-wrapper-6").forEach(function (item) {
            item.style.color = color;
        });

        document.querySelectorAll(".dropdown-button .dropdown-menu").forEach(function (item) {
            item.style.borderColor = color;
        });

        document.querySelectorAll(".dropdown-option").forEach(function (item) {
            item.style.color = color;
        });
    }

    deliveryButton.addEventListener("click", function () {
        showPage("delivery");
    });

    groupButton.addEventListener("click", function () {
        showPage("group");
    });

    function activateCategories(container, color, onSelect) {
        const buttons = container.querySelectorAll(":scope > div");

        buttons.forEach(function (button) {
            button.addEventListener("click", function () {
                buttons.forEach(function (item) {
                    item.style.backgroundColor = "transparent";
                    const label = item.querySelector("div");
                    if (label) label.style.color = color;
                });

                button.style.backgroundColor = color;
                const label = button.querySelector("div");
                if (label) label.style.color = "#ffffff";

                if (onSelect && label) {
                    onSelect(label.textContent.trim());
                }
            });
        });
    }

    const GROUP_CATEGORIES = ["생필품", "식료품", "문구", "생수/음료", "기타 잡화"];

    function getPostType(post) {
        if (post && (post.type === "delivery" || post.type === "group")) {
            return post.type;
        }
        if (post && GROUP_CATEGORIES.includes(post.category)) {
            return "group";
        }
        return "delivery";
    }

    const listEl = document.createElement("div");
    listEl.id = "postList";
    deliveryPage.appendChild(listEl);

    const groupListEl = document.createElement("div");
    groupListEl.id = "groupList";
    groupPage.appendChild(groupListEl);

    let allPosts = [];
    const state = {
        delivery: { category: "전체", sort: "마감 임박 순" },
        group: { category: "전체", sort: "마감 임박 순" }
    };

    function bindDropdown(section, type) {
        const dropdown = section.querySelector(".dropdown-button");
        if (!dropdown) return;
        const label = dropdown.querySelector(".text-wrapper-2, .text-wrapper-6");

        dropdown.addEventListener("click", function (event) {
            event.stopPropagation();
            const option = event.target.closest(".dropdown-option");

            if (option) {
                const selectedSort = option.textContent.trim();
                label.textContent = selectedSort;
                dropdown.classList.remove("open");
                state[type].sort = selectedSort;
                renderAll();
            } else {
                document.querySelectorAll(".dropdown-button.open").forEach(function (other) {
                    if (other !== dropdown) other.classList.remove("open");
                });
                dropdown.classList.toggle("open");
            }
        });
    }

    bindDropdown(deliveryPage, "delivery");
    bindDropdown(groupPage, "group");

    document.addEventListener("click", function () {
        document.querySelectorAll(".dropdown-button.open").forEach(function (dropdown) {
            dropdown.classList.remove("open");
        });
    });

    function formatWon(n) {
        return n === null || n === undefined ? null : Number(n).toLocaleString("ko-KR") + "원";
    }

    function formatAmount(min, max) {
        const a = formatWon(min);
        const b = formatWon(max);
        if (a && b) return a + " ~ " + b;
        if (a) return a + " 이상";
        if (b) return b + " 이하";
        return "금액 제한 없음";
    }

    function formatTime(t) {
        if (!t) return "-";
        const parts = t.split(":");
        const h = Number(parts[0]);
        const m = parts[1];
        const period = h < 12 ? "오전" : "오후";
        const hour12 = h % 12 === 0 ? 12 : h % 12;
        return period + " " + hour12 + ":" + m;
    }

    function getDeadlineTimestamp(post) {
        if (post.deadline) {
            const ts = new Date(post.deadline).getTime();
            if (Number.isFinite(ts)) return ts;
        }
        if (post.deadlineTime) {
            const parts = String(post.deadlineTime).split(":");
            if (parts.length >= 2) {
                const base = post.createdAt ? new Date(post.createdAt) : new Date();
                if (!Number.isNaN(base.getTime())) {
                    const target = new Date(base);
                    target.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
                    return target.getTime();
                }
            }
        }
        return null;
    }

    function getEnrolledCount(post) {
        if (Array.isArray(post.participantIds)) {
            return post.participantIds.length;
        }
        const currentCount = Array.isArray(post.participants) ? post.participants.length : 0;
        return currentCount + (post.organizer || post.creatorId ? 1 : 0);
    }

    function isPostClosed(post) {
        const rawStatus = String(post.status || "").trim().toLowerCase();
        if (["closed", "마감", "모집 마감", "completed", "완료", "cancelled", "취소"].includes(rawStatus)) {
            return true;
        }
        const deadlineTs = getDeadlineTimestamp(post);
        if (deadlineTs !== null && Date.now() > deadlineTs) {
            return true;
        }
        const max = Number(post.maxParticipants ?? post.maxMembers ?? 0);
        const totalEnrolled = getEnrolledCount(post);
        if (max > 0 && totalEnrolled >= max) {
            return true;
        }
        return false;
    }

    function makeInfo(label, value) {
        const row = document.createElement("div");
        row.className = "post-info";

        const k = document.createElement("span");
        k.className = "post-info-label";
        k.textContent = label;

        const v = document.createElement("span");
        v.className = "post-info-value";
        v.textContent = value;

        row.append(k, v);
        return row;
    }

    function renderPost(post) {
        const card = document.createElement("div");
        card.className = "post-card";

        const top = document.createElement("div");
        top.className = "post-top";

        const category = document.createElement("span");
        category.className = "post-category";
        category.textContent = post.category;

        const closed = isPostClosed(post);
        const statusLabel = closed ? "모집 마감" : "모집 중";

        const status = document.createElement("span");
        status.className = "post-status" + (closed ? " closed" : "");
        status.textContent = statusLabel;

        top.append(category, status);

        const title = document.createElement("h3");
        title.className = "post-title";
        title.textContent = post.title;

        const body = document.createElement("div");
        body.className = "post-body";
        const isGroup = getPostType(post) === "group";
        body.append(
            makeInfo("장소", post.location),
            makeInfo("모집 마감", formatTime(post.deadlineTime)),
            makeInfo(isGroup ? "구매 시간" : "주문 시간", formatTime(post.orderTime)),
            makeInfo("예상 금액", formatAmount(post.minAmount, post.maxAmount))
        );

        const footer = document.createElement("div");
        footer.className = "post-footer";
        const enrolled = getEnrolledCount(post);
        footer.textContent = "👥 " + enrolled + " / " + post.maxParticipants + "명";

        card.append(top, title, body, footer);

        card.addEventListener("click", function () {
            window.location.href = "post_detail.html?id=" + encodeURIComponent(post.id);
        });
        return card;
    }

    function matchesCategory(post, name) {
        if (name === "전체") return true;
        if (name === "카페") {
            return post.category === "카페" || post.category === "카페/디저트";
        }
        return post.category === name;
    }

    function timeToMinutes(t) {
        if (!t) return Number.MAX_SAFE_INTEGER;
        const parts = String(t).split(":");
        if (parts.length < 2) return Number.MAX_SAFE_INTEGER;
        return Number(parts[0]) * 60 + Number(parts[1]);
    }

    function sortPosts(posts, sortBy) {
        const list = posts.slice();
        if (sortBy === "최신 순") {
            return list.sort(function (a, b) {
                return new Date(b.createdAt) - new Date(a.createdAt) || Number(b.id) - Number(a.id);
            });
        }

        return list.sort(function (a, b) {
            const aClosed = isPostClosed(a) ? 1 : 0;
            const bClosed = isPostClosed(b) ? 1 : 0;
            if (aClosed !== bClosed) return aClosed - bClosed;

            if (sortBy === "빠른 주문 순") {
                const diff = timeToMinutes(a.orderTime) - timeToMinutes(b.orderTime);
                if (diff !== 0) return diff;
            } else {
                const aDeadline = getDeadlineTimestamp(a) ?? Number.MAX_SAFE_INTEGER;
                const bDeadline = getDeadlineTimestamp(b) ?? Number.MAX_SAFE_INTEGER;
                if (aDeadline !== bDeadline) return aDeadline - bDeadline;
            }

            return new Date(b.createdAt) - new Date(a.createdAt);
        });
    }

    function showEmpty(container, title, description) {
        container.classList.add("is-empty");

        const empty = document.createElement("div");
        empty.className = "empty-posts";

        const p = document.createElement("p");
        p.textContent = title;
        const span = document.createElement("span");
        span.textContent = description;

        empty.append(p, span);
        container.appendChild(empty);
    }

    function renderPostList(container, type) {
        container.textContent = "";
        container.classList.remove("is-empty");

        const typePosts = allPosts.filter(function (post) {
            return getPostType(post) === type;
        });

        if (typePosts.length === 0) {
            showEmpty(container, "아직 등록된 게시물이 없습니다.", "새로운 게시물이 등록되면 여기에 표시됩니다.");
            return;
        }

        const { category, sort } = state[type];
        const filtered = typePosts.filter(function (post) {
            return matchesCategory(post, category);
        });

        if (filtered.length === 0) {
            showEmpty(
                container,
                "\"" + category + "\" 카테고리의 게시물이 없습니다.",
                "다른 카테고리를 선택하거나 직접 모집글을 작성해 보세요."
            );
            return;
        }

        sortPosts(filtered, sort).forEach(function (post) {
            container.appendChild(renderPost(post));
        });
    }

    function renderAll() {
        renderPostList(listEl, "delivery");
        renderPostList(groupListEl, "group");
    }

    async function loadPosts() {
        try {
            const response = await fetch("http://localhost:3000/api/posts");
            if (!response.ok) throw new Error("HTTP " + response.status);
            allPosts = await response.json();
            renderAll();
        } catch (error) {
            console.error("목록 불러오기 오류:", error);
            [listEl, groupListEl].forEach(function (container) {
                container.textContent = "";
                container.classList.add("is-empty");
                container.textContent = "모집글을 불러올 수 없어요. 백엔드 서버가 실행 중인지 확인해 주세요.";
            });
        }
    }

    activateCategories(
        document.querySelector(".delivery-categories"),
        "#ffb238",
        function (name) {
            state.delivery.category = name;
            renderPostList(listEl, "delivery");
        }
    );

    activateCategories(
        document.querySelector("#group-page .group"),
        "#52b788",
        function (name) {
            state.group.category = name;
            renderPostList(groupListEl, "group");
        }
    );

    const tabParam = new URLSearchParams(window.location.search).get("tab");
    const initialTab =
        tabParam === "group" || window.location.hash === "#group-page"
            ? "group"
            : "delivery";
    showPage(initialTab);
    loadPosts();

    try {
        const notice = sessionStorage.getItem("postCreatedNotice");
        if (notice) {
            sessionStorage.removeItem("postCreatedNotice");
            const toast = document.createElement("div");
            toast.className = "main-toast";
            toast.textContent = notice;
            document.body.appendChild(toast);
            setTimeout(function () {
                toast.remove();
            }, 3000);
        }
    } catch (_) {}
});
