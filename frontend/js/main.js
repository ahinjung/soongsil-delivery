document.addEventListener("DOMContentLoaded", function () {
    const deliveryPage = document.querySelector("#delivery-page");
    const groupPage = document.querySelector("#group-page");

    const deliveryButton = document.querySelector(".div-2 .view");
    const groupButton = document.querySelector(".div-2 .do-something-wrapper");

    const headerLine = document.querySelector(".header-2");
    const logo = document.querySelector(".text-wrapper-7");
    const headerLinks = document.querySelectorAll(".header .text-wrapper-8");
    const accountButton = document.querySelector(".style-filled");
    const accountText = document.querySelector(".do-something-7");

    function showPage(type) {
        const isDelivery = type === "delivery";
        const color = isDelivery ? "#ffb238" : "#52b788";

        deliveryPage.style.display = isDelivery ? "block" : "none";
        groupPage.style.display = isDelivery ? "none" : "block";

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

    document.querySelectorAll(".dropdown-button").forEach(function (dropdown) {
        const label = dropdown.querySelector(".text-wrapper-2, .text-wrapper-6");

        dropdown.addEventListener("click", function (event) {
            const option = event.target.closest(".dropdown-option");

            if (option) {
                label.textContent = option.textContent;
                dropdown.classList.remove("open");
            } else {
                dropdown.classList.toggle("open");
            }
        });
    });

    const listEl = document.createElement("div");
    listEl.id = "postList";
    deliveryPage.appendChild(listEl);

    const groupListEl = document.createElement("div");
    groupListEl.id = "groupList";
    groupListEl.classList.add("is-empty");

    const groupEmpty = document.createElement("div");
    groupEmpty.className = "empty-posts";

    const groupEmptyTitle = document.createElement("p");
    groupEmptyTitle.textContent = "아직 등록된 게시물이 없습니다.";
    const groupEmptyDesc = document.createElement("span");
    groupEmptyDesc.textContent = "새로운 게시물이 등록되면 여기에 표시됩니다.";

    groupEmpty.append(groupEmptyTitle, groupEmptyDesc);
    groupListEl.appendChild(groupEmpty);
    groupPage.appendChild(groupListEl);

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
        const currentCount = Array.isArray(post.participants) ? post.participants.length : 0;
        const totalEnrolled = currentCount + (post.organizer || post.creatorId ? 1 : 0);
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
        body.append(
            makeInfo("장소", post.location),
            makeInfo("모집 마감", formatTime(post.deadlineTime)),
            makeInfo("주문 시간", formatTime(post.orderTime)),
            makeInfo("예상 금액", formatAmount(post.minAmount, post.maxAmount))
        );

        const footer = document.createElement("div");
        footer.className = "post-footer";
        footer.textContent = "👥 최대 " + post.maxParticipants + "명";

        card.append(top, title, body, footer);

        card.addEventListener("click", function () {
            window.location.href = "post_detail.html?id=" + encodeURIComponent(post.id);
        });
        return card;
    }

    let allPosts = [];
    let currentCategory = "전체";

    function matchesCategory(post, name) {
        if (name === "전체") return true;
        if (name === "카페") {
            return post.category === "카페" || post.category === "카페/디저트";
        }
        return post.category === name;
    }

    function showEmpty(title, description) {
        listEl.classList.add("is-empty");

        const empty = document.createElement("div");
        empty.className = "empty-posts";

        const p = document.createElement("p");
        p.textContent = title;
        const span = document.createElement("span");
        span.textContent = description;

        empty.append(p, span);
        listEl.appendChild(empty);
    }

    function renderPosts() {
        listEl.textContent = "";
        listEl.classList.remove("is-empty");

        if (allPosts.length === 0) {
            showEmpty("아직 등록된 게시물이 없습니다.", "새로운 게시물이 등록되면 여기에 표시됩니다.");
            return;
        }

        const filtered = allPosts.filter(function (post) {
            return matchesCategory(post, currentCategory);
        });

        if (filtered.length === 0) {
            showEmpty(
                "\"" + currentCategory + "\" 카테고리의 게시물이 없습니다.",
                "다른 카테고리를 선택하거나 직접 모집글을 작성해 보세요."
            );
            return;
        }

        filtered.slice().reverse().forEach(function (post) {
            listEl.appendChild(renderPost(post));
        });
    }

    async function loadPosts() {
        try {
            const response = await fetch("http://localhost:3000/api/posts");
            if (!response.ok) throw new Error("HTTP " + response.status);
            allPosts = await response.json();
            renderPosts();
        } catch (error) {
            console.error("목록 불러오기 오류:", error);
            listEl.textContent = "";
            listEl.classList.add("is-empty");
            listEl.textContent = "모집글을 불러올 수 없어요. 백엔드 서버가 실행 중인지 확인해 주세요.";
        }
    }

    activateCategories(
        document.querySelector(".delivery-categories"),
        "#ffb238",
        function (name) {
            currentCategory = name;
            renderPosts();
        }
    );

    activateCategories(
        document.querySelector("#group-page .group"),
        "#52b788"
    );

    showPage("delivery");
    loadPosts();
});
