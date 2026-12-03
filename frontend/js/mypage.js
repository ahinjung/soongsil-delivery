document.addEventListener("DOMContentLoaded", async function () {

    let currentUser = await Auth.getCurrentUser();

    if (!currentUser) {
        alert("로그인이 필요합니다.");
        window.location.href = "login.html";
        return;
    }

    const nicknameElement = document.getElementById("userNickname");
    const emailElement = document.getElementById("userEmail");
    const profileImage = document.getElementById("profileImage");

    const profileModal = document.getElementById("profileModal");
    const editProfileBtn = document.getElementById("editProfileBtn");
    const cancelEditBtn = document.getElementById("cancelEditBtn");
    const profileForm = document.getElementById("profileForm");

    const editNickname = document.getElementById("editNickname");
    const editProfileImage = document.getElementById("editProfileImage");

    const createdTab = document.getElementById("createdTab");
    const joinedTab = document.getElementById("joinedTab");
    const orderList = document.getElementById("orderList");

    const createdCount = document.getElementById("createdCount");
    const joinedCount = document.getElementById("joinedCount");

    let createdOrders = [];
    let joinedOrders = [];
    let currentTab = "created";

    const defaultProfile =
        "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">' +
            '<circle cx="50" cy="50" r="50" fill="#eaf2fa"/>' +
            '<circle cx="50" cy="37" r="18" fill="#8ab6dc"/>' +
            '<path d="M17 91 Q17 57 50 57 Q83 57 83 91" fill="#8ab6dc"/>' +
            '</svg>'
        );

    function displayProfile() {
        nicknameElement.textContent = currentUser.nickname;
        emailElement.textContent = currentUser.email;

        profileImage.src =
            currentUser.profileImage || defaultProfile;
    }

    displayProfile();

    editProfileBtn.addEventListener("click", function () {
        editNickname.value = currentUser.nickname;
        editProfileImage.value = "";
        profileModal.hidden = false;
    });

    cancelEditBtn.addEventListener("click", function () {
        profileModal.hidden = true;
    });

    profileModal.addEventListener("click", function (event) {
        if (event.target === profileModal) {
            profileModal.hidden = true;
        }
    });

    function readImage(file) {
        return new Promise(function (resolve, reject) {
            const reader = new FileReader();

            reader.onload = function () {
                resolve(reader.result);
            };

            reader.onerror = function () {
                reject(new Error("이미지를 읽을 수 없습니다."));
            };

            reader.readAsDataURL(file);
        });
    }

    profileForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const newNickname = editNickname.value.trim();
        const imageFile = editProfileImage.files[0];

        if (newNickname.length < 2 || newNickname.length > 8) {
            alert("닉네임은 2~8자로 입력해주세요.");
            return;
        }

        if (imageFile) {
            if (!["image/jpeg", "image/png"].includes(imageFile.type)) {
                alert("JPG 또는 PNG 파일만 가능합니다.");
                return;
            }

            if (imageFile.size > 5 * 1024 * 1024) {
                alert("이미지는 5MB 이하만 가능합니다.");
                return;
            }
        }

        const submitBtn = profileForm.querySelector('[type="submit"]');
        submitBtn.disabled = true;

        try {
            let imageData;

            if (imageFile) {
                imageData = await readImage(imageFile);
            }

            const result = await Auth.updateProfile(
                newNickname,
                imageData
            );

            currentUser = result.user;

            displayProfile();
            profileModal.hidden = true;

            alert("프로필이 수정되었습니다.");

        } catch (error) {
            alert(error.message);
        } finally {
            submitBtn.disabled = false;
        }
    });

    function showOrderMessage(message) {
        orderList.innerHTML = "";

        const element = document.createElement("p");
        element.className = "empty-message";
        element.textContent = message;

        orderList.appendChild(element);
    }

    async function loadOrders() {
        showOrderMessage("주문 내역을 불러오는 중입니다.");

        try {
            createdOrders = await Auth.getCreatedOrders();
            joinedOrders = await Auth.getJoinedOrders();

            updateOrderCounts();
            displayOrders(currentTab);

        } catch (error) {
            showOrderMessage("주문 내역을 불러오지 못했습니다.");
            console.error(error);
        }
    }

    function updateOrderCounts() {
        createdCount.textContent = createdOrders.length + "건";
        joinedCount.textContent = joinedOrders.length + "건";
    }

    function getOrderStatusLabel(order) {
        const rawStatus = String(order.status || "").trim();
        if (["완료", "completed", "취소", "cancelled"].includes(rawStatus.toLowerCase())) {
            return rawStatus;
        }
        if (["마감", "모집 마감", "closed"].includes(rawStatus.toLowerCase())) {
            return "모집 마감";
        }
        if (order.deadlineTime) {
            const parts = String(order.deadlineTime).split(":");
            if (parts.length >= 2) {
                const base = order.createdAt ? new Date(order.createdAt) : new Date();
                if (!Number.isNaN(base.getTime())) {
                    const target = new Date(base);
                    target.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
                    if (Date.now() > target.getTime()) {
                        return "모집 마감";
                    }
                }
            }
        }
        const max = Number(order.maxParticipants ?? 0);
        const count = Array.isArray(order.participantIds) ? order.participantIds.length : 0;
        if (max > 0 && count >= max) {
            return "모집 마감";
        }
        return rawStatus || "모집 중";
    }

    const GROUP_CATEGORIES = ["생필품", "식료품", "문구", "생수/음료", "기타 잡화"];

    function getOrderTypeLabel(order) {
        if (order.type === "group" || GROUP_CATEGORIES.includes(order.category)) {
            return "공동구매";
        }
        return "배달";
    }

    function displayOrders(type) {

        const orders = type === "created"
            ? createdOrders
            : joinedOrders;

        orderList.innerHTML = "";

        if (orders.length === 0) {
            showOrderMessage("주문 내역이 없습니다.");
            return;
        }

        orders.forEach(function (order) {

            const card = document.createElement("div");
            card.className = "order-card";
            card.addEventListener("click", function () {
                window.location.href = "post_detail.html?id=" + encodeURIComponent(order.id);
            });

            const typeBadge = document.createElement("span");
            const typeLabel = getOrderTypeLabel(order);
            typeBadge.className = "order-type-badge " + (typeLabel === "공동구매" ? "is-group" : "is-delivery");
            typeBadge.textContent = typeLabel + (order.category ? " · " + order.category : "");

            const title = document.createElement("h4");
            title.textContent = order.title || "제목 없음";

            const date = document.createElement("p");

            date.textContent = "작성 날짜: " +
                (order.createdAt
                    ? new Date(order.createdAt)
                        .toLocaleDateString("ko-KR")
                    : "미정");

            const location = document.createElement("p");
            location.textContent = "수령 장소: " +
                (order.location || "미정");

            const count = document.createElement("p");

            const participantCount =
                Array.isArray(order.participantIds)
                    ? order.participantIds.length
                    : 0;

            count.textContent = "참여 인원: " +
                participantCount + "/" +
                (order.maxParticipants || "-") + "명";

            const status = document.createElement("p");
            const statusText = getOrderStatusLabel(order);

            status.textContent = "진행 상태: " + statusText;

            if (statusText === "모집 중") {
                status.style.color = "#3498db";
            } else if (statusText === "완료") {
                status.style.color = "#27ae60";
            } else if (statusText === "모집 마감" || statusText === "마감") {
                status.style.color = "#e67e22";
            }

            status.style.fontWeight = "bold";

            card.appendChild(typeBadge);
            card.appendChild(title);
            card.appendChild(date);
            card.appendChild(location);
            card.appendChild(count);

            if (type === "joined" && Array.isArray(order.participants)) {
                const me = order.participants.find(function (p) {
                    return p && p.id === currentUser.id;
                });
                if (me) {
                    const myStatus = document.createElement("p");
                    const isApproved = ["approved", "accepted", "confirmed", "참여 확정"].includes(me.status);
                    myStatus.textContent = "내 참여 상태: " + (isApproved ? "참여 확정" : "승인 대기");
                    myStatus.style.color = isApproved ? "#27ae60" : "#e67e22";
                    myStatus.style.fontWeight = "bold";
                    card.appendChild(myStatus);
                }
            }

            card.appendChild(status);

            const detailLink = document.createElement("a");
            detailLink.href = "post_detail.html?id=" + encodeURIComponent(order.id);
            detailLink.textContent = "상세 보기 ›";
            detailLink.addEventListener("click", function (e) {
                e.stopPropagation();
            });
            card.appendChild(detailLink);

            orderList.appendChild(card);
        });
    }

    createdTab.addEventListener("click", function () {
        currentTab = "created";

        createdTab.classList.add("active");
        joinedTab.classList.remove("active");

        loadOrders();
    });

    joinedTab.addEventListener("click", function () {
        currentTab = "joined";

        joinedTab.classList.add("active");
        createdTab.classList.remove("active");

        loadOrders();
    });

    loadOrders();

    async function logout() {
        try {
            await Auth.logout();
        } catch (error) {
            console.error(error);
        }
    }

    document.getElementById("logoutBtn")
        .addEventListener("click", logout);

    const headerLogoutBtn =
        document.getElementById("headerLogoutBtn");

    if (headerLogoutBtn) {
        headerLogoutBtn.addEventListener("click", logout);
    }

    document.getElementById("deleteAccountBtn")
        .addEventListener("click", async function () {

            const confirmed = confirm(
                "정말 회원 탈퇴하시겠습니까?\n" +
                "탈퇴 후 회원 정보는 복구할 수 없습니다."
            );

            if (!confirmed) {
                return;
            }

            try {
                const result = await Auth.deleteAccount();

                alert(result.message);

                window.location.href = "login.html";

            } catch (error) {
                alert(error.message);
            }
        });
});
