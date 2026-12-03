document.addEventListener("DOMContentLoaded", async function () {
    const headerLogoutBtn = document.getElementById("headerLogoutBtn");
    if (headerLogoutBtn) {
        headerLogoutBtn.addEventListener("click", async function (e) {
            e.preventDefault();
            headerLogoutBtn.disabled = true;
            try {
                await Auth.logout();
            } catch (error) {
                console.error("로그아웃 오류:", error);
                localStorage.removeItem("authToken");
                sessionStorage.removeItem("authToken");
                window.location.href = "login.html";
            }
        });
    }

    const meResult = await Auth.getCurrentUser();
    const currentUser = meResult && meResult.user ? meResult.user : meResult;

    if (!currentUser) {
        alert("로그인이 필요한 서비스입니다.");
        window.location.href = "login.html";
        return;
    }

    const form = document.getElementById("createPostForm");
    const formCard = document.getElementById("createPostCard");
    const pageTitle = document.getElementById("pageTitle");
    const pageDesc = document.getElementById("pageDesc");
    const categorySelect = document.getElementById("category");
    const titleInput = document.getElementById("title");
    const orderTimeLabel = document.getElementById("orderTimeLabel");
    const settlement1Label = document.getElementById("settlement1Label");
    const settlement2Label = document.getElementById("settlement2Label");
    const storeUrlLabel = document.getElementById("storeUrlLabel");
    const storeUrlInput = document.getElementById("storeUrl");
    const submitBtn = document.getElementById("submitBtn");
    const minAmountInput = document.getElementById("minAmount");
    const maxAmountInput = document.getElementById("maxAmount");
    const cancelBtn = document.getElementById("cancelBtn");

    const TYPE_CONFIG = {
        delivery: {
            pageTitle: "함께 주문하기 모집글 작성",
            pageDesc: "숭실대 학우들과 배달비를 나누고 함께 주문해 보세요!",
            categories: ["한식", "치킨/피자", "중식", "일식", "양식", "분식", "카페/디저트", "기타"],
            titlePlaceholder: "예) 정보과학관 앞에서 치킨 같이 시킬 분!",
            orderTimeLabel: '주문 예정 시간 (당일) <span class="required">*</span>',
            settlement1: "1/N (배달비 포함)",
            settlement2: "개인 메뉴별 정산",
            storeUrlLabel: "배달 음식점 링크 (선택)",
            storeUrlPlaceholder: "배달의민족 또는 쿠팡이츠 링크 주소"
        },
        group: {
            pageTitle: "함께 사는 공동구매 모집글 작성",
            pageDesc: "숭실대 학우들과 생필품·식료품을 함께 구매하고 생활비를 아껴 보세요!",
            categories: ["생필품", "식료품", "문구", "생수/음료", "기타 잡화"],
            titlePlaceholder: "예) 레지던스홀 생수 2L 묶음 같이 사요!",
            orderTimeLabel: '구매 예정 시간 (당일) <span class="required">*</span>',
            settlement1: "1/N (균등 분할)",
            settlement2: "개인 품목별 정산",
            storeUrlLabel: "상품 / 판매처 링크 (선택)",
            storeUrlPlaceholder: "쿠팡, 네이버 등 공동구매 상품 링크 주소"
        }
    };

    function getSelectedPostType() {
        const checked = document.querySelector('input[name="postType"]:checked');
        return checked && checked.value === "group" ? "group" : "delivery";
    }

    function applyPostTypeUI(type) {
        const cfg = TYPE_CONFIG[type] || TYPE_CONFIG.delivery;

        if (formCard) {
            formCard.classList.toggle("is-group", type === "group");
        }
        if (pageTitle) pageTitle.textContent = cfg.pageTitle;
        if (pageDesc) pageDesc.textContent = cfg.pageDesc;
        if (titleInput) titleInput.placeholder = cfg.titlePlaceholder;
        if (orderTimeLabel) orderTimeLabel.innerHTML = cfg.orderTimeLabel;
        if (settlement1Label) settlement1Label.textContent = cfg.settlement1;
        if (settlement2Label) settlement2Label.textContent = cfg.settlement2;
        if (storeUrlLabel) storeUrlLabel.textContent = cfg.storeUrlLabel;
        if (storeUrlInput) storeUrlInput.placeholder = cfg.storeUrlPlaceholder;

        const prevCategory = categorySelect.value;
        categorySelect.innerHTML = "";
        const defaultOpt = document.createElement("option");
        defaultOpt.value = "";
        defaultOpt.textContent = "카테고리를 선택해 주세요";
        categorySelect.appendChild(defaultOpt);

        cfg.categories.forEach(function (cat) {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            categorySelect.appendChild(opt);
        });

        if (cfg.categories.includes(prevCategory)) {
            categorySelect.value = prevCategory;
        } else {
            categorySelect.value = "";
        }
    }

    const initialTypeParam = new URLSearchParams(window.location.search).get("type");
    const initialType = initialTypeParam === "group" ? "group" : "delivery";
    const initialRadio = document.querySelector('input[name="postType"][value="' + initialType + '"]');
    if (initialRadio) {
        initialRadio.checked = true;
    }
    applyPostTypeUI(initialType);

    document.querySelectorAll('input[name="postType"]').forEach(function (radio) {
        radio.addEventListener("change", function () {
            clearAllErrors();
            applyPostTypeUI(getSelectedPostType());
        });
    });

    const allowedBuildings = [
        "정보과학관", "형남공학관", "조만식기념관", "베어드홀",
        "미래관", "진리관", "숭덕경상관", "문화관",
        "안익태기념관", "중앙도서관", "학생회관", "신양관", "레지던스홀(기숙사)"
    ];

    function formatNumber(inputEl) {
        inputEl.addEventListener("input", function (e) {
            let value = e.target.value;
            let numbersOnly = "";

            for (let i = 0; i < value.length; i++) {
                let char = value[i];
                if (char >= "0" && char <= "9") {
                    numbersOnly += char;
                }
            }

            if (numbersOnly === "") {
                e.target.value = "";
            } else {
                let numberValue = Number(numbersOnly);
                e.target.value = numberValue.toLocaleString("ko-KR");
            }
        });
    }

    formatNumber(minAmountInput);
    formatNumber(maxAmountInput);

    const timeSyncFns = [];

    function setupTimeSelect(targetId) {
        const hidden = document.getElementById(targetId);
        const periodSel = document.querySelector('[data-time-for="' + targetId + '"][data-part="period"]');
        const hourSel = document.querySelector('[data-time-for="' + targetId + '"][data-part="hour"]');
        const minuteSel = document.querySelector('[data-time-for="' + targetId + '"][data-part="minute"]');

        function addOption(select, value, text, isPlaceholder) {
            const opt = document.createElement("option");
            opt.value = value;
            opt.textContent = text;
            if (isPlaceholder) {
                opt.disabled = true;
                opt.selected = true;
            }
            select.appendChild(opt);
        }

        addOption(periodSel, "", "오전/오후", true);
        addOption(periodSel, "AM", "오전");
        addOption(periodSel, "PM", "오후");

        addOption(hourSel, "", "시", true);
        for (let h = 1; h <= 12; h++) {
            addOption(hourSel, String(h), h + "시");
        }

        addOption(minuteSel, "", "분", true);
        for (let m = 0; m < 60; m += 5) {
            addOption(minuteSel, String(m), String(m).padStart(2, "0") + "분");
        }

        function sync() {
            if (periodSel.value === "" || hourSel.value === "" || minuteSel.value === "") {
                hidden.value = "";
                return;
            }

            let hour = Number(hourSel.value) % 12;
            if (periodSel.value === "PM") {
                hour += 12;
            }

            hidden.value =
                String(hour).padStart(2, "0") + ":" + String(minuteSel.value).padStart(2, "0");
        }

        periodSel.addEventListener("change", sync);
        hourSel.addEventListener("change", sync);
        minuteSel.addEventListener("change", sync);
        timeSyncFns.push(sync);
    }

    setupTimeSelect("deadlineTime");
    setupTimeSelect("orderTime");

    function showError(inputId, errorId, message) {
        const inputEl = document.getElementById(inputId);
        const errorEl = document.getElementById(errorId);

        if (inputEl) {
            inputEl.classList.add("input-error");
        }

        const timeSelects = document.querySelectorAll('[data-time-for="' + inputId + '"]');
        for (let i = 0; i < timeSelects.length; i++) {
            timeSelects[i].classList.add("input-error");
        }

        if (errorEl) {
            errorEl.textContent = message;
        }
    }

    function clearAllErrors() {
        const errorInputs = document.querySelectorAll(".input-error");
        for (let i = 0; i < errorInputs.length; i++) {
            errorInputs[i].classList.remove("input-error");
        }

        const errorMsgs = document.querySelectorAll(".error-msg");
        for (let i = 0; i < errorMsgs.length; i++) {
            errorMsgs[i].textContent = "";
        }
    }

    form.addEventListener("submit", async function (e) {
        e.preventDefault();
        clearAllErrors();
        timeSyncFns.forEach(function (syncFn) {
            syncFn();
        });

        let isFormValid = true;

        const postType = getSelectedPostType();
        const category = document.getElementById("category").value;
        const title = document.getElementById("title").value.trim();
        const location = document.getElementById("location").value;
        const deadlineTime = document.getElementById("deadlineTime").value;
        const orderTime = document.getElementById("orderTime").value;
        const maxParticipants = Number(document.getElementById("maxParticipants").value);

        let minAmount = null;
        if (minAmountInput.value !== "") {
            minAmount = Number(minAmountInput.value.replace(/,/g, ""));
        }

        let maxAmount = null;
        if (maxAmountInput.value !== "") {
            maxAmount = Number(maxAmountInput.value.replace(/,/g, ""));
        }

        if (category === "") {
            showError("category", "categoryError", "카테고리를 선택해 주세요.");
            isFormValid = false;
        }

        if (title === "") {
            showError("title", "titleError", "제목을 입력해 주세요.");
            isFormValid = false;
        }

        let isBuildingAllowed = false;
        for (let i = 0; i < allowedBuildings.length; i++) {
            if (allowedBuildings[i] === location) {
                isBuildingAllowed = true;
                break;
            }
        }

        if (location === "" || !isBuildingAllowed) {
            showError("location", "locationError", "숭실대 건물 목록에서 장소를 골라주세요.");
            isFormValid = false;
        }

        if (deadlineTime === "") {
            showError("deadlineTime", "deadlineTimeError", "모집 끝나는 시간을 골라주세요.");
            isFormValid = false;
        }

        if (orderTime === "") {
            showError("orderTime", "orderTimeError", "주문할 시간을 골라주세요.");
            isFormValid = false;
        } else if (deadlineTime !== "" && deadlineTime >= orderTime) {
            showError("deadlineTime", "deadlineTimeError", "마감 시간은 주문 시간보다 빨라야 해요.");
            isFormValid = false;
        }

        if (maxParticipants < 2 || maxParticipants > 10) {
            showError("maxParticipants", "participantsError", "인원은 2명에서 10명 사이로 입력해 주세요.");
            isFormValid = false;
        }

        if (minAmount !== null && maxAmount !== null && minAmount > maxAmount) {
            showError("maxAmount", "amountError", "최대 금액은 최소 금액보다 커야 해요.");
            isFormValid = false;
        }

        if (isFormValid === false) {
            const firstError = document.querySelector(".input-error");
            if (firstError) {
                firstError.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            return;
        }

        const organizer = {
            id: currentUser.id ?? currentUser.userId ?? currentUser.email,
            nickname: currentUser.nickname ?? currentUser.name ?? currentUser.username ?? "모집자"
        };
        const settlementType = document.querySelector('input[name="settlementType"]:checked').value;
        const approvalType = document.querySelector('input[name="approvalType"]:checked').value;
        const storeUrl = document.getElementById("storeUrl").value.trim();

        if (submitBtn) submitBtn.disabled = true;

        try {
            const response = await fetch("http://localhost:3000/api/posts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + Auth.getToken()
                },
                body: JSON.stringify({
                    type: postType,
                    category,
                    title,
                    location,
                    deadlineTime,
                    orderTime,
                    maxParticipants,
                    minAmount,
                    maxAmount,
                    organizer,
                    settlementType,
                    approvalType,
                    storeUrl,
                    status: "모집 중"
                }),
            });

            const result = await response.json();

            if (response.status === 401) {
                alert("로그인이 필요한 서비스입니다.");
                window.location.href = "login.html";
                return;
            }

            if (!response.ok) {
                alert(result.message || "모집글 등록에 실패했어요.");
                return;
            }

            try {
                sessionStorage.setItem("postCreatedNotice", "모집글이 정상적으로 작성되었습니다!");
            } catch (_) {}
            window.location.replace("index.html?tab=" + encodeURIComponent(postType));
            return;
        } catch (error) {
            console.error("서버 통신 오류:", error);
            alert("서버에 연결할 수 없어요. 백엔드 서버가 실행 중인지 확인해 주세요.");
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    });

    cancelBtn.addEventListener("click", function () {
        let userConfirmed = confirm("정말 작성을 취소하고 돌아가시겠어요?");
        if (userConfirmed === true) {
            window.location.href = "index.html";
        }
    });
});
