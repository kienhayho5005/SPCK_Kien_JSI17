// ==========================================
// EVERYWHERE TRIP - AI TRAVEL ASSISTANT
// ==========================================

// Các phần tử giao diện
const chatBox = document.getElementById("chatBox");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

const createTripForm = document.getElementById("createTripForm");
const createBtn = document.getElementById("createBtn");

const tripPreview = document.getElementById("tripPreview");
const saveTripBtn = document.getElementById("saveTripBtn");
const statusMessage = document.getElementById("statusMessage");

// ==========================================
// FIREBASE FUNCTIONS
// ==========================================

const functions = firebase.app().functions("asia-southeast1");

// Kết nối Functions Emulator khi chạy trên máy
functions.useEmulator("127.0.0.1", 5001);

const travelAssistant = functions.httpsCallable("travelAssistant");

// Lịch sử trò chuyện
let chatHistory = [];

// Lịch trình đang xem trước
let currentTrip = null;

// ==========================================
// KIỂM TRA ĐĂNG NHẬP
// ==========================================

auth.onAuthStateChanged((user) => {
  if (!user) {
    statusMessage.textContent =
      "Bro cần đăng nhập để sử dụng AI và lưu chuyến đi.";
    sendBtn.disabled = true;
    createBtn.disabled = true;
    saveTripBtn.disabled = true;
  } else {
    statusMessage.textContent = "";
    sendBtn.disabled = false;
    createBtn.disabled = false;
  }
});

// ==========================================
// HIỂN THỊ TIN NHẮN
// ==========================================

function addMessage(content, role) {
  const message = document.createElement("div");

  message.classList.add("message");

  if (role === "user") {
    message.classList.add("user-message");
  } else {
    message.classList.add("ai-message");
  }

  message.textContent = content;
  chatBox.appendChild(message);

  chatBox.scrollTop = chatBox.scrollHeight;
}

// ==========================================
// CHAT VỚI AI
// ==========================================

async function sendMessage() {
  const message = chatInput.value.trim();

  if (!message) return;

  if (!auth.currentUser) {
    statusMessage.textContent = "Bro hãy đăng nhập trước nhé.";
    return;
  }

  if (chatHistory.length >= 12) {
    chatHistory = chatHistory.slice(-10);
  }

  addMessage(message, "user");

  chatHistory.push({
    role: "user",
    content: message,
  });

  chatInput.value = "";
  sendBtn.disabled = true;

  const loadingMessage = document.createElement("div");
  loadingMessage.className = "message ai-message";
  loadingMessage.textContent = "AI đang suy nghĩ...";
  chatBox.appendChild(loadingMessage);

  try {
    const result = await travelAssistant({
      mode: "chat",
      messages: chatHistory,
    });

    const data = result.data;

    loadingMessage.remove();

    addMessage(data.reply, "assistant");

    chatHistory.push({
      role: "assistant",
      content: data.reply,
    });
  } catch (error) {
    loadingMessage.remove();

    console.error("Chat AI error:", error);

    addMessage(
      "Không thể kết nối với AI. Bro kiểm tra Functions Emulator và thử lại nhé.",
      "assistant",
    );

    chatHistory.pop();
  } finally {
    sendBtn.disabled = !auth.currentUser;
  }
}

sendBtn.addEventListener("click", sendMessage);

chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    sendMessage();
  }
});

// ==========================================
// TẠO LỊCH TRÌNH
// ==========================================

createTripForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!auth.currentUser) {
    statusMessage.textContent = "Bro hãy đăng nhập trước nhé.";
    return;
  }

  const destination = document.getElementById("destination").value.trim();

  const startDate = document.getElementById("startDate").value;

  const endDate = document.getElementById("endDate").value;

  const budget = document.getElementById("budget").value.trim();

  const preferences = document.getElementById("preferences").value.trim();

  if (!destination) {
    statusMessage.textContent = "Hãy nhập điểm đến.";
    return;
  }

  if (startDate && endDate && endDate < startDate) {
    statusMessage.textContent = "Ngày kết thúc không được trước ngày bắt đầu.";
    return;
  }

  createBtn.disabled = true;
  saveTripBtn.disabled = true;

  currentTrip = null;

  tripPreview.textContent = "AI đang tạo lịch trình...";
  statusMessage.textContent = "Đang kết nối với AI...";

  try {
    const result = await travelAssistant({
      mode: "create",
      details: {
        destination,
        startDate,
        endDate,
        budget,
        preferences,
      },
    });

    const data = result.data;

    if (!data.hasTrip) {
      tripPreview.textContent = "AI chưa tạo được lịch trình.";
      statusMessage.textContent = data.reply;
      return;
    }

    currentTrip = data.trip;

    tripPreview.textContent =
      "Tên chuyến đi: " +
      currentTrip.name +
      "\nĐiểm đến: " +
      currentTrip.destination +
      "\nNgày bắt đầu: " +
      currentTrip.startDate +
      "\nNgày kết thúc: " +
      currentTrip.endDate +
      "\n\nLỊCH TRÌNH:\n\n" +
      currentTrip.schedule;

    statusMessage.textContent =
      "Đã tạo lịch trình! Bro kiểm tra trước khi lưu nhé.";

    saveTripBtn.disabled = false;
  } catch (error) {
    console.error("Create trip error:", error);

    tripPreview.textContent = "Không thể tạo lịch trình. Bro thử lại nhé.";

    statusMessage.textContent =
      error.message || "Đã xảy ra lỗi khi kết nối AI.";
  } finally {
    createBtn.disabled = !auth.currentUser;
  }
});

// ==========================================
// LƯU CHUYẾN ĐI VÀO FIRESTORE
// ==========================================

saveTripBtn.addEventListener("click", async () => {
  const user = auth.currentUser;

  if (!user) {
    statusMessage.textContent = "Bro cần đăng nhập để lưu chuyến đi.";
    return;
  }

  if (!currentTrip) {
    statusMessage.textContent = "Chưa có lịch trình để lưu.";
    return;
  }

  saveTripBtn.disabled = true;
  statusMessage.textContent = "Đang lưu chuyến đi...";

  try {
    await db.collection("users").doc(user.uid).collection("trips").add({
      name: currentTrip.name,
      destination: currentTrip.destination,
      startDate: currentTrip.startDate,
      endDate: currentTrip.endDate,
      schedule: currentTrip.schedule,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });

    statusMessage.textContent = "Lưu chuyến đi thành công!";

    saveTripBtn.textContent = "Đã lưu thành công";
  } catch (error) {
    console.error("Save trip error:", error);

    statusMessage.textContent = "Không thể lưu chuyến đi. Bro thử lại nhé.";

    saveTripBtn.disabled = false;
  }
});
