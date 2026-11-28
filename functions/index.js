const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { setGlobalOptions } = require("firebase-functions/v2");
const { GoogleGenAI } = require("@google/genai");

setGlobalOptions({
  region: "asia-southeast1",
  maxInstances: 5,
});

const GEMINI_API_KEY = defineSecret("GEMINI_API_KEY");

exports.travelAssistant = onCall(
  {
    secrets: [GEMINI_API_KEY],
    timeoutSeconds: 120,
    memory: "256MiB",
  },
  async (request) => {
    // Kiểm tra đăng nhập
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Vui lòng đăng nhập để sử dụng AI.",
      );
    }

    const { mode, messages, details } = request.data || {};

    if (!["chat", "create"].includes(mode)) {
      throw new HttpsError("invalid-argument", "Chế độ AI không hợp lệ.");
    }

    const instructions = `
Bạn là trợ lý AI du lịch của EVERYWHERE TRIP.

Nhiệm vụ:
- Tư vấn du lịch bằng tiếng Việt.
- Gợi ý địa điểm và hoạt động phù hợp.
- Tạo lịch trình rõ ràng theo từng ngày.
- Trả lời thân thiện, dễ hiểu và có cấu trúc.
- Không tự nhận đã tra cứu dữ liệu thời gian thực.
- Không bịa giờ mở cửa, giá vé hoặc tình trạng hoạt động.
- Nếu không chắc chắn, hãy nói rõ người dùng cần kiểm tra lại.
- Khi người dùng yêu cầu tạo lịch trình, hãy trả lời chi tiết.
`;

    try {
      const ai = new GoogleGenAI({
        apiKey: GEMINI_API_KEY.value(),
      });

      let prompt = "";

      // =========================
      // CHẾ ĐỘ CHAT
      // =========================
      if (mode === "chat") {
        if (
          !Array.isArray(messages) ||
          messages.length === 0 ||
          messages.length > 12
        ) {
          throw new HttpsError("invalid-argument", "Tin nhắn không hợp lệ.");
        }

        prompt = messages
          .map((message) => {
            if (
              !message ||
              !["user", "assistant"].includes(message.role) ||
              typeof message.content !== "string" ||
              message.content.length > 2000
            ) {
              throw new HttpsError(
                "invalid-argument",
                "Nội dung tin nhắn không hợp lệ.",
              );
            }

            return `${
              message.role === "user" ? "Người dùng" : "Trợ lý"
            }: ${message.content}`;
          })
          .join("\n\n");
      }

      // =========================
      // CHẾ ĐỘ TẠO LỊCH TRÌNH
      // =========================
      if (mode === "create") {
        if (
          !details ||
          typeof details.destination !== "string" ||
          details.destination.trim().length < 2
        ) {
          throw new HttpsError("invalid-argument", "Vui lòng nhập điểm đến.");
        }

        prompt = `
Hãy tạo lịch trình du lịch dựa trên thông tin:

Điểm đến: ${String(details.destination).slice(0, 200)}
Ngày bắt đầu: ${String(details.startDate || "").slice(0, 20)}
Ngày kết thúc: ${String(details.endDate || "").slice(0, 20)}
Ngân sách: ${String(details.budget || "Chưa cung cấp").slice(0, 200)}
Sở thích: ${String(details.preferences || "Chưa cung cấp").slice(0, 1000)}

Yêu cầu:
- Chia lịch trình theo từng ngày.
- Mỗi ngày có buổi sáng, trưa, chiều và tối nếu phù hợp.
- Gợi ý địa điểm và hoạt động cụ thể.
- Sắp xếp địa điểm hợp lý.
- Ước lượng chi phí khi có cơ sở và ghi rõ đó là ước lượng.
- Không khẳng định giờ mở cửa hay giá vé hiện tại.
- Trình bày rõ ràng, dễ đọc.
`;
      }

      // =========================
      // GỌI GEMINI + THỬ LẠI
      // =========================
      let response = null;
      let lastError = null;

      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`Đang gọi Gemini lần ${attempt}/3...`);

          response = await ai.models.generateContent({
            model: "gemini-3.8-flash",
            contents: prompt,
            config: {
              systemInstruction: instructions,
              temperature: 0.7,
            },
          });

          console.log("Gemini phản hồi thành công.");
          break;
        } catch (error) {
          lastError = error;

          const status = Number(error.status || error.code);

          console.error(`Gemini lỗi lần ${attempt}/3:`, status, error.message);

          // Chỉ thử lại với lỗi tạm thời
          const temporaryErrors = [429, 500, 502, 503, 504];

          if (!temporaryErrors.includes(status)) {
            throw error;
          }

          if (attempt < 3) {
            const delay = attempt * 2000;

            console.log(`Đang chờ ${delay / 1000} giây trước khi thử lại...`);

            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        }
      }

      if (!response) {
        throw lastError || new Error("Gemini không phản hồi sau 3 lần thử.");
      }

      // =========================
      // LẤY KẾT QUẢ
      // =========================
      const reply = response.text;

      if (!reply || !reply.trim()) {
        throw new Error("Gemini không trả về nội dung.");
      }

      // =========================
      // TRẢ KẾT QUẢ VỀ FRONTEND
      // =========================
      return {
        reply: reply,

        hasTrip: mode === "create",

        trip:
          mode === "create"
            ? {
                name: `Du lịch ${details.destination}`,
                destination: details.destination.trim(),
                startDate: String(details.startDate || ""),
                endDate: String(details.endDate || ""),
                schedule: reply,
              }
            : {
                name: "",
                destination: "",
                startDate: "",
                endDate: "",
                schedule: "",
              },
      };
    } catch (error) {
      console.error("Gemini Travel AI error:", error);

      if (error instanceof HttpsError) {
        throw error;
      }

      const status = Number(error.status || error.code);

      if ([429, 500, 502, 503, 504].includes(status)) {
        throw new HttpsError(
          "unavailable",
          "Gemini đang quá tải. Bro đợi một chút rồi thử lại nhé.",
        );
      }

      throw new HttpsError(
        "internal",
        "Gemini đang gặp sự cố. Bro thử lại sau nhé.",
      );
    }
  },
);
