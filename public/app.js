/**
 * MoodLens AI - 프론트엔드 상태 및 로직 관리
 */

// 1. 상태 관리 객체
const state = {
  inputText: "",
  isLoading: false,
  errorMessage: "",
  result: null,
  isModalOpen: false,
  maxChars: 2000
};

// 2. DOM 요소 참조
const elements = {
  textarea: document.getElementById("sentimentText"),
  analyzeButton: document.getElementById("analyzeButton"),
  charCount: document.getElementById("charCount"),
  errorMessage: document.getElementById("errorMessage"),
  resultModal: document.getElementById("resultModal"),
  resultBadge: document.getElementById("resultBadge"),
  confidenceValue: document.getElementById("confidenceValue"),
  confidenceBar: document.getElementById("confidenceBar"),
  resultReason: document.getElementById("resultReason"),
  reanalyzeButton: document.getElementById("reanalyzeButton"),
  modalCloseButton: document.getElementById("modalCloseButton")
};

// 3. 초기화 및 이벤트 리스너 등록
function init() {
  // 텍스트 입력 시 글자 수 카운터 업데이트 및 상태 저장
  elements.textarea.addEventListener("input", (e) => {
    state.inputText = e.target.value;
    updateCharCount();
  });

  // 분석 버튼 클릭
  elements.analyzeButton.addEventListener("click", handleAnalyzeClick);

  // 모달 닫기 버튼
  elements.modalCloseButton.addEventListener("click", closeModal);
  
  // 다시 분석하기 버튼 (입력창 포커스)
  elements.reanalyzeButton.addEventListener("click", () => {
    closeModal();
    elements.textarea.focus();
  });

  // ESC 키로 모달 닫기
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.isModalOpen) {
      closeModal();
    }
  });

  // 모달 바깥 영역(backdrop) 클릭 시 닫기
  elements.resultModal.addEventListener("click", (e) => {
    if (e.target === elements.resultModal) {
      closeModal();
    }
  });
}

// 4. 주요 기능 함수들

/**
 * 글자 수 카운터 업데이트
 */
function updateCharCount() {
  const currentLength = state.inputText.length;
  elements.charCount.textContent = `${currentLength} / ${state.maxChars}`;
  
  if (currentLength > state.maxChars) {
    elements.charCount.style.color = "var(--color-negative)";
  } else {
    elements.charCount.style.color = "var(--color-muted)";
  }
}

/**
 * 에러 메시지 설정
 */
function setError(message) {
  state.errorMessage = message;
  elements.errorMessage.textContent = message;
}

/**
 * 로딩 상태 업데이트
 */
function setLoading(loading) {
  state.isLoading = loading;
  elements.analyzeButton.disabled = loading;
  elements.analyzeButton.textContent = loading ? "분석 중..." : "감성 분석하기";
}

/**
 * 입력 검증 로직
 */
function validateInput() {
  const text = state.inputText.trim();
  
  if (!text) {
    setError("분석할 텍스트를 입력해주세요.");
    return false;
  }
  
  if (text.length > state.maxChars) {
    setError(`${state.maxChars}자 이하로 입력해주세요.`);
    return false;
  }
  
  setError("");
  return true;
}

/**
 * 실제 API 호출 함수
 */
async function analyzeSentiment(text) {
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text })
    });

    const payload = await response.json();

    if (!response.ok || !payload.ok) {
      // 서버에서 정의한 에러 메시지가 있으면 사용, 없으면 기본 메시지
      const errorMsg = payload?.error?.message || "분석 요청 중 문제가 발생했습니다.";
      throw new Error(errorMsg);
    }

    return payload.data;
  } catch (err) {
    // 네트워크 오류 등의 경우
    if (err.name === "TypeError" && err.message === "Failed to fetch") {
      throw new Error("서버에 연결할 수 없습니다. 네트워크 상태를 확인해주세요.");
    }
    throw err;
  }
}

/**
 * 분석 버튼 클릭 핸들러
 */
async function handleAnalyzeClick() {
  if (!validateInput()) return;

  setLoading(true);

  try {
    // 실제 API 호출
    const result = await analyzeSentiment(state.inputText.trim());
    openResultModal(result);
  } catch (error) {
    setError(error.message || "분석 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    console.error(error);
  } finally {
    setLoading(false);
  }
}

/**
 * 결과 모달 열기
 */
function openResultModal(result) {
  state.result = result;
  state.isModalOpen = true;

  // 데이터 렌더링 (보안을 위해 textContent 사용)
  elements.resultBadge.textContent = result.label_ko;
  elements.resultBadge.className = `badge ${result.sentiment}`;
  elements.confidenceValue.textContent = `${result.confidence}%`;
  elements.confidenceBar.style.width = `${result.confidence}%`;
  elements.resultReason.textContent = result.reason;

  // 모달 표시
  elements.resultModal.hidden = false;
}

/**
 * 모달 닫기
 */
function closeModal() {
  state.isModalOpen = false;
  elements.resultModal.hidden = true;
}

// 5. 실행
init();
