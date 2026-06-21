import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminLogin.css";
import {
  auth,
  provider,
  signInWithPopup,
  database,
  ref,
  get,
} from "../services/FirebaseService";
import Swal from "sweetalert2";


const StaffLogin = () => {
 const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const userEmail = user.email;

        // Check if the user is staff
        const adminRef = ref(database, "EmployeesData");
        const snapshot = await get(adminRef);

        let isAdmin = false;
        snapshot.forEach((adminSnapshot) => {
          if (adminSnapshot.val().gmail === userEmail) {
            isAdmin = true;
          }
        });

        if (isAdmin) {
          navigate("/staff/dashboard"); // Redirect to admin dashboard
        } else {
          await auth.signOut();
          navigate("/staff/"); // Redirect to home or login page
        }
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [navigate]);

  const handleSignInClick = async () => {
    setLoading(true);
    try {
      // Sign in with Google
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const userEmail = user.email;

      // Check if the user is an admin
      const adminRef = ref(database, "EmployeesData");
      const snapshot = await get(adminRef);

      let isAdmin = false;

      snapshot.forEach((adminSnapshot) => {
        if (adminSnapshot.val().gmail === userEmail) {
          isAdmin = true;
        }
      });

      if (isAdmin) {
        // Redirect to the admin dashboard
        Swal.fire({
          title: "Welcome!",
          text: `Hello, ${user.displayName}`,
          imageUrl: user.photoURL,
          imageAlt: "User Image",
          icon: "success",
          confirmButtonText: "OK",
        }).then(() => {
          navigate("/staff/dashboard"); // Redirect to admin dashboard
        });
      } else {
        // Sign out the user and show an error message
        Swal.fire({
          title: "Access Denied",
          text: "You are not authorized to access this page!!!!",
          icon: "error",
          confirmButtonText: "OK",
        }).then(async () => {
          await auth.signOut();
          navigate("/staff/login"); // Redirect to home or login page
        });
      }
    } catch (error) {
      Swal.fire({
        title: "Error!",
        text: error.message,
        icon: "error",
        confirmButtonText: "OK",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <img
          src="/assets/img/logo512.png"
          alt="User Icon"
          className="login-icon"
        />
        <h2>Christ Life Academy</h2>
        <h5>Employee Portal</h5>
        <p>Sign in to continue</p>
        <button className="google-button" onClick={handleSignInClick}>
          <img
            src="https://www.gstatic.com/images/branding/googleg/1x/googleg_standard_color_48dp.png"
            alt="Google Logo"
            className="google-icon"
          />
          {loading ? "Signing in..." : "Sign in with Google Account"}
        </button>
      </div>
    </div>
  );
}

export default StaffLogin
