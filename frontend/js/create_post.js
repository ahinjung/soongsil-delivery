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
    const postTypeInputs = document.querySelectorAll('input[name="postType"]');
    const categorySelect = document.getElementById("category");
    const titleInput = document.getElementById("title");
    const formPageTitle = document.getElementById("formPageTitle");
    const formPageDesc = document.getElementById("formPageDesc");
    const storeUrlLabel = document.getElementById("storeUrlLabel");
    const storeUrlInput = document.getElementById("storeUrl");
    const minAmountInput = document.getElementById("minAmount");
    const maxAmountInput = document.getElementById("maxAmount");
    const cancelBtn = document.getElementById("cancelBtn");

    const deliveryCategories = [
        "한식", "치킨/피자", "중식", "일식",
        "양식", "분식", "카페/디저트", "기타"
    ];

    const groupCategories = [
        "생필품", "식료품", "문구", "생수/음료", "기타 잡화"
    ];

    function getSelectedPostType() {
        const checked = document.querySelector('input[name="postType"]:checked');
        return checked && checked.value === "group" ? "group" : "delivery";
    }

    function updateFormByPostType(postType) {
        const isGroup = postType === "group";
        const options = isGroup ? groupCategories : deliveryCategories;
        const currentValue = categorySelect.value;

        categorySelect.innerHTML = "";
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "카테고리를 선택해 주세요";
        categorySelect.appendChild(placeholder);

        options.forEach(function (cat) {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            categorySelect.appendChild(opt);
        });

        categorySelect.value = options.includes(currentValue) ? currentValue : "";

        if (formPageTitle) {
            formPageTitle.textContent = isGroup
                ? "함께 사는 공동구매 모집글 작성"
                : "함께 주문하기 모집글 작성";
        }
        if (formPageDesc) {
            formPageDesc.textContent = isGroup
                ? "대용량 생필품·식자재 등을 숭실대 학우들과 함께 구매해 보세요!"
                : "숭실대 학우들과 배달비를 나누고 함께 주문해 보세요!";
        }
        if (titleInput) {
            titleInput.placeholder = isGroup
                ? "예) 진리관 앞에서 생수·휴지 같이 공동구매하실 분!"
                : "예) 정보과학관 앞에서 치킨 같이 시킬 분!";
        }
        if (storeUrlLabel) {
            storeUrlLabel.textContent = isGroup ? "상품 링크 (선택)" : "배달 음식점 링크 (선택)";
        }
        if (storeUrlInput) {
            storeUrlInput.placeholder = isGroup
                ? "쿠팡, 네이버쇼핑 등 공동구매 상품 링크 주소"
                : "배달의민족 또는 쿠팡이츠 링크 주소";
        }
    }

    postTypeInputs.forEach(function (radio) {
        radio.addEventListener("change", function () {
            updateFormByPostType(getSelectedPostType());
        });
    });

    updateFormByPostType(getSelectedPostType());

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
                String(hour).padStart(2, "0") + ":" + String(minuteSel.value).padStart
