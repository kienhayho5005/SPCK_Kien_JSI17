document.addEventListener("DOMContentLoaded", function () {
  const tripList = document.getElementById("tripList");

  if (!tripList) {
    console.error("Không tìm thấy #tripList!");
    return;
  }

  console.log("Main.js đã chạy!");

  async function loadTrips(user) {
    tripList.textContent = "Đang tải lịch sử chuyến đi...";

    try {
      const snapshot = await db
        .collection("users")
        .doc(user.uid)
        .collection("trips")
        .orderBy("createdAt", "desc")
        .get();

      tripList.innerHTML = "";

      if (snapshot.empty) {
        tripList.innerHTML = `
          <div class="col-12 text-center">
            <h5>Chưa có chuyến đi nào.</h5>
            <p>Hãy tạo chuyến đi đầu tiên!</p>
          </div>
        `;
        return;
      }

      snapshot.forEach((doc) => {
        const trip = doc.data();
        const tripId = doc.id;

        const col = document.createElement("div");
        col.className = "col-md-6 col-lg-4 mb-4";

        const card = document.createElement("div");
        card.className = "card h-100 shadow-sm p-3";

        const title = document.createElement("h5");
        title.className = "card-title";
        title.textContent = trip.name || "Chuyến đi chưa có tên";

        const destination = document.createElement("p");
        destination.textContent =
          "Địa điểm: " + (trip.destination || "Chưa có thông tin");

        const date = document.createElement("p");
        date.textContent =
          "Thời gian: " +
          (trip.startDate || "?") +
          " đến " +
          (trip.endDate || "?");

        const scheduleTitle = document.createElement("strong");
        scheduleTitle.textContent = "Lịch trình chi tiết:";

        const schedule = document.createElement("p");
        schedule.textContent = trip.schedule || "Chưa có lịch trình";
        schedule.style.whiteSpace = "pre-line";

        // Nút sửa
        const editButton = document.createElement("button");
        editButton.className = "btn btn-warning btn-sm mt-2 me-2";
        editButton.textContent = "Sửa chuyến đi";

        editButton.addEventListener("click", function () {
          window.location.href =
            "edit-trip.html?id=" + encodeURIComponent(tripId);
        });

        // Nút xóa
        const deleteButton = document.createElement("button");
        deleteButton.className = "btn btn-danger btn-sm mt-2";
        deleteButton.textContent = "Xóa chuyến đi";

        deleteButton.addEventListener("click", function () {
          deleteTrip(tripId, user);
        });

        card.append(
          title,
          destination,
          date,
          scheduleTitle,
          schedule,
          editButton,
          deleteButton,
        );

        col.appendChild(card);
        tripList.appendChild(col);
      });

      console.log("Đã hiển thị danh sách chuyến đi!");
    } catch (error) {
      console.error("Lỗi tải lịch sử:", error);
      tripList.textContent = "Không thể tải lịch sử: " + error.message;
    }
  }

  // Xóa chuyến đi
  async function deleteTrip(tripId, user) {
    if (!confirm("Mày có chắc chắn muốn xóa chuyến đi này không?")) {
      return;
    }

    try {
      await db
        .collection("users")
        .doc(user.uid)
        .collection("trips")
        .doc(tripId)
        .delete();

      alert("Đã xóa chuyến đi!");
      await loadTrips(user);
    } catch (error) {
      console.error("Lỗi xóa chuyến đi:", error);
      alert("Không thể xóa: " + error.message);
    }
  }

  // Theo dõi đăng nhập
  auth.onAuthStateChanged(
    function (user) {
      if (user) {
        loadTrips(user);
      } else {
        tripList.innerHTML = `
          <div class="col-12 text-center">
            <p>Đăng nhập để xem lịch sử chuyến đi.</p>
          </div>
        `;
      }
    },
    function (error) {
      console.error("Lỗi xác định tài khoản:", error);
      tripList.textContent = "Không thể kiểm tra tài khoản.";
    },
  );
});
