const ARTBOARD_WIDTH = 390;
const ARTBOARD_HEIGHT = 844;
const LANDING_DURATION_MS = 3000;

const appShell = document.getElementById("app-shell");
const menuOpenButtons = document.querySelectorAll(".nav-hit--menu, .nav-hit--practice-menu, .nav-hit--bible-menu, .nav-hit--community-menu, .nav-hit--cutius-menu");
const homeButtons = document.querySelectorAll(".nav-hit--home, .nav-hit--bible-home, .nav-hit--community-home, .nav-hit--cutius-home");
const aboutOpenButton = document.querySelector(".nav-hit--about");
const aboutMenuButton = document.querySelector(".nav-hit--about-menu");
const aboutHomeButton = document.querySelector(".nav-hit--about-home");
const menuOverlay = document.getElementById("menu-overlay");
const menuCloseButton = document.getElementById("menu-close");
const menuPracticeButton = document.getElementById("menu-practice");
const menuBibleButton = document.getElementById("menu-bible");
const menuCommunityButton = document.getElementById("menu-community");
const menuMypageButton = document.getElementById("menu-mypage");
const openBibleReaderButton = document.getElementById("open-bible-reader");
const closeBibleReaderButton = document.getElementById("close-bible-reader");
const bibleReaderScreen = document.getElementById("bible-reader-screen");
const bibleReaderPage = document.getElementById("bible-reader-page");
const biblePrevButton = document.getElementById("bible-prev");
const bibleNextButton = document.getElementById("bible-next");
const openCuteCardButton = document.getElementById("open-cute-card");
const openPracticeCardButton = document.getElementById("open-practice-card");
const openResearchRecordButton = document.getElementById("open-research-record");
const researchCloseButton = document.querySelector(".research-screen__close");
const researchPhotoInput = document.getElementById("research-photo-input");
const researchPhotoPreview = document.getElementById("research-photo-preview");
const researchPhotoArea = document.querySelector(".research-screen__photo");
const openCommunityWriteButton = document.querySelector(".community-screen__write");
const closeCommunityWriteButton = document.querySelector(".community-write-screen__close");
const cutiusScreen = document.getElementById("cutius-screen");
const cutiusScreenBackground = document.querySelector("#cutius-screen .cutius-screen__bg");
const cutiusCamera = document.getElementById("cutius-camera");
const cutiusCameraMessage = document.getElementById("cutius-camera-message");
const cutiusStartButton = document.getElementById("cutius-start");
const cutiusResultCloseButton = document.getElementById("cutius-result-close");
const researchCardBackground = document.querySelector("#cute-card-screen .card-screen__bg");
const cuteCardBackground = document.querySelector("#practice-card-screen .card-screen__bg");
const cardCloseButtons = document.querySelectorAll(".card-screen__close");

const BIBLE_PAGES = [
  "./assets/bible-page-07.svg",
  "./assets/bible-page-08.svg",
  "./assets/bible-page-09.svg",
  "./assets/bible-page-10.svg",
  "./assets/bible-page-11.svg",
  "./assets/bible-page-12.svg",
  "./assets/bible-page-13.svg",
  "./assets/bible-page-14.svg",
  "./assets/bible-page-15.svg",
  "./assets/bible-page-16.svg",
  "./assets/bible-page-17.svg",
  "./assets/bible-page-18.svg",
  "./assets/bible-page-19.svg",
  "./assets/bible-page-20.svg",
  "./assets/bible-page-21.svg",
];

const CUTE_CARD_PAGES = [
  "./assets/cute-card-38.svg",
  "./assets/cute-card-39.svg",
  "./assets/cute-card-40.svg",
  "./assets/cute-card-41.svg",
  "./assets/cute-card-42.svg",
  "./assets/cute-card-43.svg",
  "./assets/cute-card-44.svg",
  "./assets/cute-card-45.svg",
];

const RESEARCH_CARD_PAGES = [
  "./assets/research-card-47.svg",
  "./assets/research-card-48.svg",
  "./assets/research-card-49.svg",
  "./assets/research-card-50.svg",
  "./assets/research-card-51.svg",
  "./assets/research-card-52.svg",
  "./assets/research-card-53.svg",
];

const CUTIUS_RESULT_PAGES = [
  "./assets/cutius-result-31.svg",
  "./assets/cutius-result-42.svg",
  "./assets/cutius-result-43.svg",
  "./assets/cutius-result-44.svg",
  "./assets/cutius-result-45.svg",
  "./assets/cutius-result-46.svg",
];

const CUTIUS_LOADING_PAGE = "./assets/cutius-loading.svg";
const CUTIUS_CAMERA_PAGE = "./assets/cutius-screen.svg";

let currentBiblePage = 0;
let currentCuteCardIndex = -1;
let currentResearchCardIndex = -1;
let currentCutiusResultIndex = -1;
let bibleSwipeStartX = 0;
let bibleSwipeStartY = 0;
let bibleSwipeDeltaX = 0;
let bibleSwipeActive = false;
let bibleSwipePointerId = null;
let cutiusCameraStream = null;
let cutiusCaptureDataUrl = "";
let cutiusLoadingTimeoutId = null;

const BIBLE_SWIPE_THRESHOLD = 72;
const BIBLE_SWIPE_MAX_DRAG = 110;

function fitArtboard() {
  const scale = Math.min(window.innerWidth / ARTBOARD_WIDTH, window.innerHeight / ARTBOARD_HEIGHT);
  appShell.style.setProperty("--shell-scale", `${Math.max(scale, 0.01)}`);
}

fitArtboard();
window.addEventListener("resize", fitArtboard);
window.addEventListener("orientationchange", fitArtboard);

window.setTimeout(() => {
  document.body.classList.add("is-home");
}, LANDING_DURATION_MS);

function openMenu() {
  document.body.classList.add("is-menu-open");
  menuOverlay.setAttribute("aria-hidden", "false");
}

function closeMenu() {
  document.body.classList.remove("is-menu-open");
  menuOverlay.setAttribute("aria-hidden", "true");
}

function stopCutiusCamera() {
  if (cutiusLoadingTimeoutId) {
    window.clearTimeout(cutiusLoadingTimeoutId);
    cutiusLoadingTimeoutId = null;
  }

  if (cutiusCameraStream) {
    cutiusCameraStream.getTracks().forEach((track) => track.stop());
    cutiusCameraStream = null;
  }

  if (cutiusCamera) {
    cutiusCamera.srcObject = null;
  }

  if (cutiusCameraMessage) {
    cutiusCameraMessage.hidden = true;
  }
}

function setCutiusMode(mode) {
  if (!cutiusScreen) {
    return;
  }

  cutiusScreen.classList.toggle("is-loading", mode === "loading");
  cutiusScreen.classList.toggle("is-result", mode === "result");
}

async function startCutiusCamera() {
  if (!cutiusCamera || !cutiusCameraMessage) {
    return;
  }

  setCutiusMode("camera");

  if (!navigator.mediaDevices?.getUserMedia) {
    cutiusCameraMessage.textContent = "이 기기에서는 카메라를 사용할 수 없어요.";
    cutiusCameraMessage.hidden = false;
    return;
  }

  stopCutiusCamera();

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: "environment" },
      },
      audio: false,
    });

    cutiusCameraStream = stream;
    cutiusCamera.srcObject = stream;
    cutiusCameraMessage.hidden = true;
  } catch (error) {
    cutiusCameraMessage.textContent = "카메라 권한을 허용하면 여기에 화면이 보여요.";
    cutiusCameraMessage.hidden = false;
  }
}

function showPracticeScreen() {
  document.body.classList.add("is-practice");
  document.body.classList.remove("is-bible", "is-community", "is-cutius", "is-card-cute", "is-card-practice", "is-research-record");
  stopCutiusCamera();
}

function showBibleScreen() {
  document.body.classList.add("is-bible");
  document.body.classList.remove("is-practice", "is-community", "is-cutius", "is-card-cute", "is-card-practice", "is-bible-reader", "is-research-record");
  stopCutiusCamera();
}

function showCommunityScreen() {
  document.body.classList.add("is-community");
  document.body.classList.remove("is-practice", "is-bible", "is-cutius", "is-card-cute", "is-card-practice", "is-bible-reader", "is-research-record", "is-community-write");
  stopCutiusCamera();
}

function showCutiusScreen() {
  document.body.classList.add("is-cutius");
  document.body.classList.remove("is-practice", "is-bible", "is-community", "is-card-cute", "is-card-practice", "is-bible-reader", "is-research-record", "is-community-write");
  if (cutiusScreenBackground) {
    cutiusScreenBackground.style.backgroundImage = `url("${CUTIUS_CAMERA_PAGE}")`;
  }
  startCutiusCamera();
}

function closeCutiusResult() {
  if (cutiusScreenBackground) {
    cutiusScreenBackground.style.backgroundImage = `url("${CUTIUS_CAMERA_PAGE}")`;
  }

  setCutiusMode("camera");
  startCutiusCamera();
}

function showHomeScreen() {
  document.body.classList.remove("is-about", "is-practice", "is-bible", "is-community", "is-cutius", "is-card-cute", "is-card-practice", "is-bible-reader", "is-research-record", "is-community-write");
  stopCutiusCamera();
}

function showAboutScreen() {
  document.body.classList.add("is-about");
  document.body.classList.remove("is-practice", "is-bible", "is-community", "is-cutius", "is-card-cute", "is-card-practice", "is-bible-reader", "is-research-record", "is-community-write");
  stopCutiusCamera();
}

function showCuteCard() {
  if (cuteCardBackground && CUTE_CARD_PAGES.length > 0) {
    currentCuteCardIndex = (currentCuteCardIndex + 1) % CUTE_CARD_PAGES.length;
    cuteCardBackground.style.backgroundImage = `url("${CUTE_CARD_PAGES[currentCuteCardIndex]}")`;
  }

  document.body.classList.add("is-practice", "is-card-practice");
  document.body.classList.remove("is-card-cute", "is-research-record");
}

function showResearchCard() {
  if (researchCardBackground && RESEARCH_CARD_PAGES.length > 0) {
    currentResearchCardIndex = (currentResearchCardIndex + 1) % RESEARCH_CARD_PAGES.length;
    researchCardBackground.style.backgroundImage = `url("${RESEARCH_CARD_PAGES[currentResearchCardIndex]}")`;
  }

  document.body.classList.add("is-practice", "is-card-cute");
  document.body.classList.remove("is-card-practice", "is-research-record");
}

function closeCard() {
  document.body.classList.remove("is-card-cute", "is-card-practice", "is-research-record");
}

function showResearchRecord() {
  document.body.classList.add("is-practice", "is-research-record");
}

function closeResearchRecord() {
  document.body.classList.remove("is-research-record");
}

function showCommunityWriteScreen() {
  document.body.classList.add("is-community", "is-community-write");
  stopCutiusCamera();
}

function closeCommunityWriteScreen() {
  document.body.classList.remove("is-community-write");
}

function captureCutiusPhoto() {
  if (!cutiusCamera || cutiusCamera.readyState < 2) {
    return "";
  }

  const canvas = document.createElement("canvas");
  canvas.width = cutiusCamera.videoWidth || 325;
  canvas.height = cutiusCamera.videoHeight || 453;

  const context = canvas.getContext("2d");

  if (!context) {
    return "";
  }

  context.drawImage(cutiusCamera, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

function showRandomCutiusResult() {
  if (!cutiusScreenBackground || CUTIUS_RESULT_PAGES.length === 0) {
    return;
  }

  let nextResultIndex = Math.floor(Math.random() * CUTIUS_RESULT_PAGES.length);

  if (CUTIUS_RESULT_PAGES.length > 1) {
    while (nextResultIndex === currentCutiusResultIndex) {
      nextResultIndex = Math.floor(Math.random() * CUTIUS_RESULT_PAGES.length);
    }
  }

  currentCutiusResultIndex = nextResultIndex;
  setCutiusMode("result");
  cutiusScreenBackground.style.backgroundImage = `url("${CUTIUS_RESULT_PAGES[currentCutiusResultIndex]}")`;
}

function runCutiusTest() {
  if (!cutiusScreenBackground) {
    return;
  }

  cutiusCaptureDataUrl = captureCutiusPhoto();
  stopCutiusCamera();
  setCutiusMode("loading");
  cutiusScreenBackground.style.backgroundImage = `url("${CUTIUS_LOADING_PAGE}")`;

  cutiusLoadingTimeoutId = window.setTimeout(() => {
    cutiusLoadingTimeoutId = null;
    showRandomCutiusResult();
  }, 3000);
}

function renderBiblePage() {
  if (!bibleReaderPage) {
    return;
  }

  bibleReaderPage.style.backgroundImage = `url("${BIBLE_PAGES[currentBiblePage]}")`;
  bibleReaderPage.style.transform = "";
  bibleReaderPage.style.opacity = "";
  document.body.classList.toggle("is-bible-reader-first-page", currentBiblePage === 0);
}

function openBibleReader() {
  currentBiblePage = 0;
  renderBiblePage();
  document.body.classList.add("is-bible", "is-bible-reader");
}

function closeBibleReader() {
  currentBiblePage = 0;
  document.body.classList.remove("is-bible-reader");
  document.body.classList.remove("is-bible-reader-first-page");
}

function showPreviousBiblePage() {
  currentBiblePage = Math.max(0, currentBiblePage - 1);
  renderBiblePage();
}

function showNextBiblePage() {
  currentBiblePage = Math.min(BIBLE_PAGES.length - 1, currentBiblePage + 1);
  renderBiblePage();
}

function resetBibleSwipe(cancelTransition = false) {
  if (!bibleReaderPage) {
    return;
  }

  if (cancelTransition) {
    bibleReaderPage.style.transition = "none";
  } else {
    bibleReaderPage.style.transition = "";
  }

  bibleReaderPage.style.transform = "translateX(0px)";
  bibleReaderPage.style.opacity = "1";

  if (cancelTransition) {
    window.requestAnimationFrame(() => {
      if (bibleReaderPage) {
        bibleReaderPage.style.transition = "";
      }
    });
  }
}

function handleBibleSwipeStart(event) {
  if (!bibleReaderPage || !document.body.classList.contains("is-bible-reader")) {
    return;
  }

  if (event.target instanceof Element && event.target.closest(".bible-reader-screen__close")) {
    return;
  }

  bibleSwipeActive = true;
  bibleSwipePointerId = event.pointerId;
  bibleSwipeStartX = event.clientX;
  bibleSwipeStartY = event.clientY;
  bibleSwipeDeltaX = 0;
  bibleReaderPage.style.transition = "none";
}

function handleBibleSwipeMove(event) {
  if (!bibleSwipeActive || event.pointerId !== bibleSwipePointerId || !bibleReaderPage) {
    return;
  }

  const deltaX = event.clientX - bibleSwipeStartX;
  const deltaY = event.clientY - bibleSwipeStartY;

  if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 10) {
    resetBibleSwipe(true);
    bibleSwipeActive = false;
    bibleSwipePointerId = null;
    return;
  }

  bibleSwipeDeltaX = Math.max(-BIBLE_SWIPE_MAX_DRAG, Math.min(BIBLE_SWIPE_MAX_DRAG, deltaX));
  const opacity = 1 - Math.min(Math.abs(bibleSwipeDeltaX) / 320, 0.18);

  bibleReaderPage.style.transform = `translateX(${bibleSwipeDeltaX}px)`;
  bibleReaderPage.style.opacity = `${opacity}`;
}

function handleBibleSwipeEnd(event) {
  if (!bibleSwipeActive || event.pointerId !== bibleSwipePointerId) {
    return;
  }

  const deltaX = bibleSwipeDeltaX;

  bibleSwipeActive = false;
  bibleSwipePointerId = null;
  bibleReaderPage?.style.removeProperty("transition");

  if (deltaX <= -BIBLE_SWIPE_THRESHOLD && currentBiblePage < BIBLE_PAGES.length - 1) {
    showNextBiblePage();
    return;
  }

  if (deltaX >= BIBLE_SWIPE_THRESHOLD && currentBiblePage > 0) {
    showPreviousBiblePage();
    return;
  }

  resetBibleSwipe(false);
}

menuOpenButtons.forEach((button) => {
  button.addEventListener("click", openMenu);
});
menuCloseButton?.addEventListener("click", closeMenu);
menuPracticeButton?.addEventListener("click", () => {
  closeMenu();
  showPracticeScreen();
});
menuBibleButton?.addEventListener("click", () => {
  closeMenu();
  showBibleScreen();
});
menuCommunityButton?.addEventListener("click", () => {
  closeMenu();
  showCommunityScreen();
});
menuMypageButton?.addEventListener("click", () => {
  closeMenu();
  showCutiusScreen();
});
aboutOpenButton?.addEventListener("click", showAboutScreen);
aboutMenuButton?.addEventListener("click", openMenu);
aboutHomeButton?.addEventListener("click", showHomeScreen);
homeButtons.forEach((button) => {
  button.addEventListener("click", showHomeScreen);
});
openCuteCardButton?.addEventListener("click", showResearchCard);
openPracticeCardButton?.addEventListener("click", showCuteCard);
openResearchRecordButton?.addEventListener("click", showResearchRecord);
researchCloseButton?.addEventListener("click", closeResearchRecord);
openCommunityWriteButton?.addEventListener("click", showCommunityWriteScreen);
closeCommunityWriteButton?.addEventListener("click", closeCommunityWriteScreen);
cutiusStartButton?.addEventListener("click", runCutiusTest);
cutiusResultCloseButton?.addEventListener("click", closeCutiusResult);
researchPhotoInput?.addEventListener("change", () => {
  const file = researchPhotoInput.files?.[0];

  if (!file || !researchPhotoPreview || !researchPhotoArea) {
    return;
  }

  researchPhotoPreview.src = URL.createObjectURL(file);
  researchPhotoArea.classList.add("has-image");
});
openBibleReaderButton?.addEventListener("click", openBibleReader);
closeBibleReaderButton?.addEventListener("click", closeBibleReader);
biblePrevButton?.addEventListener("click", showPreviousBiblePage);
bibleNextButton?.addEventListener("click", showNextBiblePage);
bibleReaderScreen?.addEventListener("pointerdown", handleBibleSwipeStart);
bibleReaderScreen?.addEventListener("pointermove", handleBibleSwipeMove);
bibleReaderScreen?.addEventListener("pointerup", handleBibleSwipeEnd);
bibleReaderScreen?.addEventListener("pointercancel", handleBibleSwipeEnd);
cardCloseButtons.forEach((button) => {
  button.addEventListener("click", closeCard);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMenu();
  }
});
