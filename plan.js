document.addEventListener("DOMContentLoaded", function () {
  const tripForm = document.getElementById("tripForm");

  if (!tripForm) {
    console.error("Không tìm thấy #tripForm!");
    return;
  }

  let isSaving = false;

  tripForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (isSaving) return;

    const submitButton = tripForm.querySelector(
      'button[type="submit"], input[type="submit"]',
    );

    // Lấy dữ liệu form
    const tripName = document.getElementById("tripName").value.trim();
    const destination = document.getElementById("destination").value.trim();
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const schedule = document.getElementById("schedule").value.trim();

    // Kiểm tra dữ liệu
    if (!tripName || !destination || !startDate || !endDate || !schedule) {
      alert("Vui lòng nhập đầy đủ thông tin!");
      return;
    }

    if (endDate < startDate) {
      alert("Ngày kết thúc không được trước ngày bắt đầu!");
      return;
    }

    isSaving = true;

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "ĐANG LƯU...";
    }

    try {
      console.log("BƯỚC 1: Bắt đầu kiểm tra Firebase");

      // Kiểm tra Firebase Auth
      const user = auth.currentUser;

      console.log("BƯỚC 2: USER =", user);

      if (!user) {
        alert("Mày chưa đăng nhập!");

        isSaving = false;

        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent = "TẠO CHUYẾN ĐI";
        }

        return;
      }

      console.log("BƯỚC 3: UID =", user.uid);
      console.log("BƯỚC 4: Bắt đầu lưu Firestore");

      // Lưu dữ liệu
      const docRef = await db
        .collection("users")
        .doc(user.uid)
        .collection("trips")
        .add({
          name: tripName,
          destination: destination,
          startDate: startDate,
          endDate: endDate,
          schedule: schedule,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });

      console.log("BƯỚC 5: ĐÃ LƯU THÀNH CÔNG!");
      console.log("Trip ID:", docRef.id);

      alert("Tạo chuyến đi thành công!");

      tripForm.reset();

      console.log("BƯỚC 6: Chuyển về trang chủ");

      window.location.replace("main.html");
    } catch (error) {
      console.error("LỖI FIREBASE:", error);
      console.error("Mã lỗi:", error.code);
      console.error("Thông báo:", error.message);

      alert(
        "Không thể lưu chuyến đi!\n" +
          "Mã lỗi: " +
          (error.code || "Không xác định") +
          "\nChi tiết: " +
          error.message,
      );

      isSaving = false;

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "TẠO CHUYẾN ĐI";
      }
    }
  });

  console.log("PLAN.JS ĐÃ SẴN SÀNG!");
});
