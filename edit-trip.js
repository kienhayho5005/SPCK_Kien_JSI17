document.addEventListener("DOMContentLoaded", function () {
  const editForm = document.getElementById("editTripForm");
  const editStatus = document.getElementById("editStatus");
  const saveButton = document.getElementById("saveButton");

  // Lấy ID chuyến đi từ URL
  const params = new URLSearchParams(window.location.search);
  const tripId = params.get("id");

  if (!tripId) {
    editStatus.textContent = "Không tìm thấy ID chuyến đi!";
    return;
  }

  let currentUser = null;

  // Theo dõi trạng thái đăng nhập
  auth.onAuthStateChanged(async function (user) {
    if (!user) {
      editStatus.textContent = "Cần đăng nhập để sửa chuyến đi!";
      return;
    }

    currentUser = user;

    await loadTrip();
  });

  // Tải thông tin chuyến đi
  async function loadTrip() {
    try {
      const tripRef = db
        .collection("users")
        .doc(currentUser.uid)
        .collection("trips")
        .doc(tripId);

      const doc = await tripRef.get();

      if (!doc.exists) {
        editStatus.textContent = "Chuyến đi không tồn tại!";
        return;
      }

      const trip = doc.data();

      document.getElementById("tripName").value = trip.name || "";
      document.getElementById("destination").value = trip.destination || "";
      document.getElementById("startDate").value = trip.startDate || "";
      document.getElementById("endDate").value = trip.endDate || "";
      document.getElementById("schedule").value = trip.schedule || "";

      editStatus.textContent = "Đã tải thông tin chuyến đi!";
      editForm.style.display = "block";
    } catch (error) {
      console.error("Lỗi tải chuyến đi:", error);
      editStatus.textContent = "Không thể tải chuyến đi: " + error.message;
    }
  }

  // Lưu thay đổi
  editForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!currentUser) {
      alert("Mày cần đăng nhập trước!");
      return;
    }

    const name = document.getElementById("tripName").value.trim();
    const destination = document.getElementById("destination").value.trim();
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const schedule = document.getElementById("schedule").value.trim();

    if (!name || !destination || !startDate || !endDate || !schedule) {
      alert("Vui lòng nhập đầy đủ thông tin!");
      return;
    }

    if (endDate < startDate) {
      alert("Ngày kết thúc không được trước ngày bắt đầu!");
      return;
    }

    try {
      saveButton.disabled = true;
      saveButton.textContent = "ĐANG LƯU...";

      await db
        .collection("users")
        .doc(currentUser.uid)
        .collection("trips")
        .doc(tripId)
        .update({
          name: name,
          destination: destination,
          startDate: startDate,
          endDate: endDate,
          schedule: schedule,
        });

      alert("Cập nhật chuyến đi thành công!");

      window.location.href = "main.html";
    } catch (error) {
      console.error("Lỗi cập nhật chuyến đi:", error);

      alert("Không thể cập nhật: " + error.message);

      saveButton.disabled = false;
      saveButton.textContent = "Lưu thay đổi";
    }
  });
});
