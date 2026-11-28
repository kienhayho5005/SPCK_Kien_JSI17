document.addEventListener("DOMContentLoaded", function () {
  const getElement = (id) => document.getElementById(id);
  
  const signupBtn = getElement("signup");

  if (signupBtn) {
    signupBtn.addEventListener("click", async function (event) {
      event.preventDefault();

      const email = getElement("email")?.value.trim();
      const password = getElement("password")?.value;
      const name = getElement("name")?.value.trim();

      if (!email || !password) {
        alert("Vui lòng nhập email và mật khẩu!");
        return;
      }

      try {
        const credential = await auth.createUserWithEmailAndPassword(
          email,
          password,
        );

        const user = credential.user;

        if (name) {
          await user.updateProfile({
            displayName: name,
          });
        }

        alert("Đăng ký thành công!");
        window.location.replace("main.html");
      } catch (error) {
        console.error("Lỗi đăng ký:", error.code, error.message);
        alert(error.message);
      }
    });
  }

  const signinBtn = getElement("signin");

  if (signinBtn) {
    signinBtn.addEventListener("click", async function (event) {
      event.preventDefault();

      const email = getElement("email")?.value.trim();
      const password = getElement("password")?.value;

      if (!email || !password) {
        alert("Vui lòng nhập email và mật khẩu!");
        return;
      }

      try {
        const credential = await auth.signInWithEmailAndPassword(
          email,
          password,
        );

        alert("Đăng nhập thành công!");
        window.location.replace("main.html");
      } catch (error) {
        console.error("Lỗi đăng nhập:", error.code, error.message);
        alert(error.message);
      }
    });
  }

  const googleBtn = getElement("signingoogle");

  if (googleBtn) {
    googleBtn.addEventListener("click", async function (event) {
      event.preventDefault();

      try {
        const provider = new firebase.auth.GoogleAuthProvider();

        const result = await auth.signInWithPopup(provider);

        console.log("Google user:", result.user);

        alert("Đăng nhập Google thành công!");
        window.location.replace("main.html");
      } catch (error) {
        console.error("Lỗi Google:", error.code, error.message);
        alert(error.message);
      }
    });
  }
  // THEO DÕI TRẠNG THÁI ĐĂNG NHẬP
  auth.onAuthStateChanged(
    function (user) {
      const userInfo = getElement("userInfo");
      const userEmail = getElement("userEmail");
      const userUID = getElement("userUID");
      const userProvider = getElement("userProvider");

      if (user) {
        console.log("Đã đăng nhập:", user);

        if (userInfo) {
          userInfo.style.display = "block";
        }

        if (userEmail) {
          userEmail.style.display = "block";
          userEmail.textContent = user.email || "Không có email";
        }

        if (userUID) {
          userUID.textContent = user.uid;
        }

        if (userProvider) {
          userProvider.textContent =
            user.providerData.map((p) => p.providerId).join(", ") ||
            "Không xác định";
        }
      } else {
        console.log("Chưa đăng nhập");

        if (userInfo) {
          userInfo.style.display = "none";
        }

        if (userEmail) {
          userEmail.style.display = "none";
        }
      }
    },

    function (error) {
      console.error("Lỗi theo dõi đăng nhập:", error);
    },
  );
  // ĐĂNG XUẤT
  const logoutBtn = getElement("logout");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async function (event) {
      event.preventDefault();

      try {
        await auth.signOut();

        alert("Đã đăng xuất!");

        window.location.replace("index.html");
      } catch (error) {
        console.error("Lỗi đăng xuất:", error);
        alert(error.message);
      }
    });
  }
});
