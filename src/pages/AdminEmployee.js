import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import {
  ref,
  push,
  set,
  get,
  remove,
  onValue,
  database,
  update,
} from "../services/FirebaseService";
import { DataTable } from "simple-datatables";
import "./Swal.css";
import AdminNavBar from "../admincomponents/AdminNavBar";
import AdminFooter from "./AdminFooter";
import { auth } from "../services/FirebaseService";
import { useNavigate } from "react-router-dom";

const MySwal = withReactContent(Swal);

const AdminEmployee = () => {
  const [employees, setEmployees] = useState([]);
  const [positions, setPositions] = useState({});
  const [schedules, setSchedules] = useState({});
  const navigate = useNavigate();


    useEffect(() => {
      const unsubscribe = auth.onAuthStateChanged(async (user) => {
        if (user) {
          const userEmail = user.email;
  
          // Check if the user is an admin
          const adminRef = ref(database, "admin");
          const snapshot = await get(adminRef);
  
          let isAdmin = false;
          snapshot.forEach((adminSnapshot) => {
            if (adminSnapshot.val().email === userEmail) {
              isAdmin = true;
            }
          });
  
          if (isAdmin) {
  
          } else {
            await auth.signOut();
            navigate("/admin"); // Redirect to home or login page
          }
        }
      });
  
      // Cleanup subscription on unmount
      return () => unsubscribe();
    }, [navigate]);
  const fetchPositions = () => {
    return new Promise((resolve, reject) => {
      const posRef = ref(database, "PositionData");
      onValue(
        posRef,
        (snapshot) => {
          const data = snapshot.val();
          const positions = data
            ? Object.entries(data).map(([key, value]) => ({
                id: key,
                ...value,
              }))
            : [];
          resolve(positions);
        },
        (error) => reject(error),
        { onlyOnce: true }
      );
    });
  };

  const fetchSchedules = () => {
    return new Promise((resolve, reject) => {
      const schedRef = ref(database, "SchedulesData");
      onValue(
        schedRef,
        (snapshot) => {
          const data = snapshot.val();
          const schedules = data
            ? Object.entries(data).map(([key, value]) => ({
                id: key,
                ...value,
              }))
            : [];
          resolve(schedules);
        },
        (error) => reject(error),
        { onlyOnce: true }
      );
    });
  };

  const formatTime = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    const date = new Date();
    date.setHours(parseInt(hours, 10), parseInt(minutes, 10));
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatTimeDisplay = (time) => {
    const [hour, minute] = time.split(":").map(Number);
    const ampm = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12; // Converts hour to 12-hour format
    const formattedMinute = minute < 10 ? `0${minute}` : minute;
    return `${formattedHour}:${formattedMinute} ${ampm}`;
  };

  const handleAddEmployee = async () => {
    // Retrieve dynamic data from Firebase
    let positions = [];
    let schedules = [];
    try {
      positions = await fetchPositions();
      schedules = await fetchSchedules();
    } catch (error) {
      console.error("Error fetching data:", error);
      Swal.fire("Error", "Failed to fetch positions or schedules.", "error");
      return;
    }

    // Build dropdown options HTML strings
    const positionOptions = positions
      .map((pos) => `<option value="${pos.id}">${pos.postitle}</option>`)
      .join("");

    const scheduleOptions = schedules
      .map(
        (sch) =>
          `<option value="${sch.id}">${formatTime(sch.timeIn)} - ${formatTime(
            sch.timeOut
          )}</option>`
      )
      .join("");

    // Display the custom styled Swal modal
    const { value: formValues } = await MySwal.fire({
      title: "Add Employee",
      html: `

         <style>
      .swal2-popup {
        width: 800px !important;
        max-width: 90vw;
      }
    </style>

      <div class="swal-input-container">
        <div class="row" style="display: flex; flex-wrap: wrap; gap: 10px;">
          
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-firstname">Firstname</label>
            <input id="swal-input-firstname" class="swal-input" placeholder="Firstname">
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-lastname">Lastname</label>
            <input id="swal-input-lastname" class="swal-input" placeholder="Lastname">
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-gmail">Gmail</label>
            <input id="swal-input-gmail" class="swal-input" placeholder="Gmail">
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-contact">Contact Info</label>
            <input id="swal-input-contact" class="swal-input" placeholder="Contact Info">
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-birthdate">Birthdate</label>
            <input id="swal-input-birthdate" type="date" class="swal-input">
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-gender">Gender</label>
            <select id="swal-input-gender" class="swal-input">
              <option value="">- Select Gender -</option>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
            </select>
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-position">Position</label>
            <select id="swal-input-position" class="swal-input">
              <option value="">- Select Position -</option>
              ${positionOptions}
            </select>
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-schedule">Schedule</label>
            <select id="swal-input-schedule" class="swal-input">
              <option value="">- Select Schedule -</option>
              ${scheduleOptions}
            </select>
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-card">Latest Card Number (Scan unregistered card)</label>
            <input id="swal-input-card" class="swal-input" placeholder="Latest Card Number" disabled>
          </div>
    
          <div class="col-6" style="flex: 1 1 48%;">
            <label class="swal-label" for="swal-input-address">Address</label>
            <textarea id="swal-input-address" class="swal-input" placeholder="Address"></textarea>
          </div>
    
          <div class="col-12" style="flex: 1 1 100%;">
            <label class="swal-label" for="swal-card-timestamp">Scanned Date & Time</label>
            <div id="swal-card-timestamp" style="margin-bottom:10px; font-size: 0.9rem; color: #555;"></div>
          </div>
    
        </div>
      </div>
    `,
      customClass: {
        popup: "custom-swal-popup",
        title: "custom-swal-title",
        confirmButton: "custom-swal-confirm-btn",
        cancelButton: "custom-swal-cancel-btn",
        input: "swal-input",
      },

      focusConfirm: false,
      showCancelButton: true,
      allowOutsideClick: false,
      preConfirm: () => {
        return {
          firstname: document.getElementById("swal-input-firstname").value,
          lastname: document.getElementById("swal-input-lastname").value,
          gmail: document.getElementById("swal-input-gmail").value,
          address: document.getElementById("swal-input-address").value,
          birthdate: document.getElementById("swal-input-birthdate").value,
          contactInfo: document.getElementById("swal-input-contact").value,
          gender: document.getElementById("swal-input-gender").value,
          positionId: document.getElementById("swal-input-position").value,
          scheduleId: document.getElementById("swal-input-schedule").value,
          cardNumber: document.getElementById("swal-input-card").value,
        };
      },
      didOpen: () => {
        // Automatically subscribe to scanned card updates
        const cardRef = ref(database, "CardScanned/CardInfo");
        // Subscribe to changes using onValue (listener will update both card and timestamp)
        const unsubscribe = onValue(cardRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            // Update card number
            document.getElementById("swal-input-card").value = data.Card || "";

            // Check if InFormatted exists
            if (data.InFormatted) {
              // Debug: Log the InFormatted value to check its format
              console.log("InfFormatted:", data.InFormatted);

              // Treat the InFormatted as UTC and create a Date object
              const utcDate = new Date(data.InFormatted); // Ensure it's in UTC

              // Debug: Log the UTC Date to check
              console.log("UTC Date:", utcDate);

              // Manually adjust to UTC+8 (Philippine Standard Time)
              const phDate = new Date(utcDate.getTime()); // Add 8 hours to UTC

              // Debug: Log the adjusted Philippine Date
              console.log("PH Date (UTC+8):", phDate);

              // Format the Philippine time manually
              const year = phDate.getFullYear();
              const month = phDate.toLocaleString("en-PH", { month: "long" });
              const day = phDate.getDate();
              const hours = phDate.getHours();
              const minutes = String(phDate.getMinutes()).padStart(2, "0");
              const seconds = String(phDate.getSeconds()).padStart(2, "0");
              const ampm = hours >= 12 ? "PM" : "AM";

              const formattedTime = `${month} ${day}, ${year}, ${
                hours % 12 || 12
              }:${minutes}:${seconds} ${ampm}`;

              // Update the timestamp display
              document.getElementById("swal-card-timestamp").innerText =
                "Scanned on: " + formattedTime;
            } else {
              document.getElementById("swal-card-timestamp").innerText = "";
            }
          }
        });
        // Save unsubscribe function to later detach the listener when the modal closes
        MySwal.getPopup().unsubscribeCardListener = unsubscribe;
      },
      willClose: () => {
        // Detach the Firebase listener when the modal is about to close
        const popup = MySwal.getPopup();
        if (popup && popup.unsubscribeCardListener) {
          popup.unsubscribeCardListener();
        }
      },
    });

    // Validate required fields and save data if confirmed
    if (formValues) {
      if (!formValues.firstname || !formValues.lastname) {
        Swal.fire("Error", "Firstname and Lastname are required.", "error");
        return;
      }
      try {
        // Save the new employee data under "EmployeesData" in Firebase
        const newEmployeeId = push(ref(database, "EmployeesData")).key;
        await set(ref(database, `EmployeesData/${newEmployeeId}`), formValues);

        const newCardData = {
          Card: formValues.cardNumber,
          EmployeeKey: newEmployeeId,
          PreviousStamp: "-",
          Status: "TimeOut",
        };

        await set(ref(database, `Card/${formValues.cardNumber}`), newCardData);

        const cardRefx= ref(database, `CardScanned/CardInfo`);

        await set(cardRefx, {
          Card: "",
          InDate: "",
          InDay: "",
          InDayOfWeek: "",
          InFormatted: "",
          InMonth: "",
          InTime: "",
          InTimeStamp: "",
          InType: "",
          InUnixTimeStamp: "",
          InYear: "",
          Status: "",
          CardScanned: "",
          CardInfo: "",
        });
  

        Swal.fire("Success", "Employee added successfully!", "success");
      } catch (error) {
        Swal.fire("Error", "Failed to add employee.", "error");
        console.error("Error saving employee:", error);
      }
    }
  };

  useEffect(() => {
    // Fetch Positions Data
    const positionsRef = ref(database, "PositionData");
    const unsubscribePositions = onValue(positionsRef, (snapshot) => {
      const data = snapshot.val();
      setPositions(data || {});
    });

    // Fetch Schedules Data
    const schedulesRef = ref(database, "SchedulesData");
    const unsubscribeSchedules = onValue(schedulesRef, (snapshot) => {
      const data = snapshot.val();
      setSchedules(data || {});
    });

    // Fetch Employees Data
    const employeeRef = ref(database, "EmployeesData");
    const unsubscribeEmployee = onValue(employeeRef, (snapshot) => {
      const data = snapshot.val();
      const loadedEmployees = data
        ? Object.entries(data).map(([key, value]) => ({
            id: key,
            ...value,
          }))
        : [];
      setEmployees(loadedEmployees);
    });

    // Cleanup on unmount
    return () => {
      unsubscribePositions();
      unsubscribeSchedules();
      unsubscribeEmployee();
    };
  }, []);

  useEffect(() => {
    if (employees.length > 0) {
      const table = new DataTable("#employees-table", {
        data: {
          headings: [
            "Employee ID",
            "Name",
            "Card",
            "Email",
            "Position",
            "Schedule",
            "Action",
          ],
          data: employees.map((employee) => {
            const position = positions[employee.positionId] || {};
            const schedule = schedules[employee.scheduleId] || {};

            const formattedSchedule =
              schedule.timeIn && schedule.timeOut
                ? `${formatTime(schedule.timeIn)} - ${formatTime(
                    schedule.timeOut
                  )}`
                : "-";

            return [
              `<p>${employee.id}</p>`,
              `<p>${employee.firstname} ${employee.lastname}</p>`,
              `<p>${employee.cardNumber}</p>`,
              `<p>${employee.gmail}</p>`,
              `<p>${position.postitle || "-"}</p>`,
              `<p>${formattedSchedule}</p>`,
              ` 
                <button onclick="window.updateEmployee('${employee.id}')" class="btn btn-primary"><i class="fas fa-pen"></i> Edit</button>
                <button onclick="window.deleteEmployee('${employee.id}')" class="btn btn-danger"><i class="fas fa-trash"></i> Delete</button>
                <button onclick="window.updateCard('${employee.id}')" class="btn btn-warning"><i class="fas fa-credit-card"></i>  Card Replacement</button>
              `,
            ];
          }),
        },
        perPage: 10,
      });

      // Assign deleteProduct and updateProduct functions to window object
      window.deleteEmployee = handleDeleteEmployee;
      window.updateEmployee = (id) => {
        const employee = employees.find((p) => p.id === id);
        if (employee) {
          handleUpdateEmployee(employee);
        }
      };

      window.updateCard = (id) => {
        const employee = employees.find((p) => p.id === id);
        if (employee) {
          handleUpdateCard(employee);
        }
      };

      return () => {
        table.destroy();
      };
    }
  }, [employees, positions, schedules]);

  const handleUpdateEmployee = async (employee) => {
    // Fetch dynamic data from Firebase (Positions, Schedules)
    let positions = [];
    let schedules = [];
    try {
      positions = await fetchPositions(); // Adjust as needed
      schedules = await fetchSchedules(); // Adjust as needed
    } catch (error) {
      console.error("Error fetching data:", error);
      Swal.fire("Error", "Failed to fetch positions or schedules.", "error");
      return;
    }

    // Build dropdown options HTML strings
    const positionOptions = positions
      .map(
        (pos) =>
          `<option value="${pos.id}" ${
            pos.id === employee.positionId ? "selected" : ""
          }>${pos.postitle}</option>`
      )
      .join("");

    const scheduleOptions = schedules
      .map(
        (sch) =>
          `<option value="${sch.id}" ${
            sch.id === employee.scheduleId ? "selected" : ""
          }>${formatTime(sch.timeIn)} - ${formatTime(sch.timeOut)}</option>`
      )
      .join("");

    // Display the custom styled Swal modal
    const { value: formValues } = await MySwal.fire({
      title: "Update Employee",
      html: `

          <style>
      .swal2-popup {
        width: 800px !important;
        max-width: 90vw;
      }
    </style>
      <div class="swal-input-container">
        <div class="row">
          <div class="col-6">
            <label class="swal-label" for="swal-input-firstname">Firstname</label>
            <input id="swal-input-firstname" class="swal-input" value="${
              employee.firstname
            }" placeholder="Firstname">
          </div>
          <div class="col-6">
            <label class="swal-label" for="swal-input-lastname">Lastname</label>
            <input id="swal-input-lastname" class="swal-input" value="${
              employee.lastname
            }" placeholder="Lastname">
          </div>
    
          <div class="col-6">
            <label class="swal-label" for="swal-input-gmail">Gmail</label>
            <input id="swal-input-gmail" class="swal-input" value="${
              employee.gmail
            }" placeholder="Gmail">
          </div>
          <div class="col-6">
            <label class="swal-label" for="swal-input-contact">Contact Info</label>
            <input id="swal-input-contact" class="swal-input" value="${
              employee.contactInfo
            }" placeholder="Contact Info">
          </div>
    
          <div class="col-6">
            <label class="swal-label" for="swal-input-birthdate">Birthdate</label>
            <input id="swal-input-birthdate" type="date" class="swal-input" value="${
              employee.birthdate
            }">
          </div>
          <div class="col-6">
            <label class="swal-label" for="swal-input-gender">Gender</label>
            <select id="swal-input-gender" class="swal-input">
              <option value="Female" ${
                employee.gender === "Female" ? "selected" : ""
              }>Female</option>
              <option value="Male" ${
                employee.gender === "Male" ? "selected" : ""
              }>Male</option>
            </select>
          </div>
    
          <div class="col-6">
            <label class="swal-label" for="swal-input-position">Position</label>
            <select id="swal-input-position" class="swal-input">
              <option value="">- Select Position -</option>
              ${positionOptions}
            </select>
          </div>
          <div class="col-6">
            <label class="swal-label" for="swal-input-schedule">Schedule</label>
            <select id="swal-input-schedule" class="swal-input">
              <option value="">- Select Schedule -</option>
              ${scheduleOptions}
            </select>
          </div>
    
          <div class="col-6">
            <label class="swal-label" for="swal-input-card" >Latest Card Number</label>
            <input id="swal-input-card" class="swal-input" value="${
              employee.cardNumber
            }" disabled>
          </div>

          <div class="col-6">
            <label class="swal-label" for="swal-input-address">Address</label>
            <textarea id="swal-input-address" class="swal-input" placeholder="Address">${
              employee.address
            }</textarea>
          </div>
        </div>
      </div>
    `,
      customClass: {
        popup: "custom-swal-popup-wide",
        title: "custom-swal-title",
        confirmButton: "custom-swal-confirm-btn",
        cancelButton: "custom-swal-cancel-btn",
        input: "swal-input",
      },

      focusConfirm: false,
      showCancelButton: true,
      allowOutsideClick: false,
      preConfirm: () => {
        return {
          firstname: document.getElementById("swal-input-firstname").value,
          lastname: document.getElementById("swal-input-lastname").value,
          gmail: document.getElementById("swal-input-gmail").value,
          address: document.getElementById("swal-input-address").value,
          birthdate: document.getElementById("swal-input-birthdate").value,
          contactInfo: document.getElementById("swal-input-contact").value,
          gender: document.getElementById("swal-input-gender").value,
          positionId: document.getElementById("swal-input-position").value,
          scheduleId: document.getElementById("swal-input-schedule").value,
          cardNumber: document.getElementById("swal-input-card").value,
        };
      },
      didOpen: async () => {
        // const cardRef = ref(database, "CardScanned/CardInfo");
        // // We need to wait for a new card scan
        // await new Promise((resolve, reject) => {
        //   const unsubscribe = onValue(cardRef, (snapshot) => {
        //     const data = snapshot.val();
        //     if (data) {
        //       const cardNumber = data.Card || "";
        //       document.getElementById("swal-input-card").value = cardNumber;
        //       if (data.InFormatted) {
        //         const utcDate = new Date(data.InFormatted);
        //         const phDate = new Date(utcDate.getTime());
        //         const year = phDate.getFullYear();
        //         const month = phDate.toLocaleString("en-PH", { month: "long" });
        //         const day = phDate.getDate();
        //         const hours = phDate.getHours();
        //         const minutes = String(phDate.getMinutes()).padStart(2, "0");
        //         const seconds = String(phDate.getSeconds()).padStart(2, "0");
        //         const ampm = hours >= 12 ? "PM" : "AM";
        //         const formattedTime = `${month} ${day}, ${year}, ${hours % 12 || 12}:${minutes}:${seconds} ${ampm}`;
        //         document.getElementById("swal-card-timestamp").innerText = "Scanned on: " + formattedTime;
        //       }
        //       resolve(); // Resolves when card data is available
        //     }
        //   });
        // });
      },
      willClose: () => {
        const popup = MySwal.getPopup();
        if (popup && popup.unsubscribeCardListener) {
          popup.unsubscribeCardListener();
        }
      },
    });

    if (formValues) {
      try {
        // Update the employee data in Firebase
        await set(ref(database, `EmployeesData/${employee.id}`), formValues);



        const cardRefx= ref(database, `CardScanned/CardInfo`);
  
        await set(cardRefx, {
          Card: "",
          InDate: "",
          InDay: "",
          InDayOfWeek: "",
          InFormatted: "",
          InMonth: "",
          InTime: "",
          InTimeStamp: "",
          InType: "",
          InUnixTimeStamp: "",
          InYear: "",
          Status: "",
          CardScanned: "",
          CardInfo: "",
        });
  

        Swal.fire("Success", "Employee updated successfully!", "success");
      } catch (error) {
        Swal.fire("Error", "Failed to update employee.", "error");
        console.error("Error updating employee:", error);
      }
    }
  };

  const handleDeleteEmployee = async (employee) => {
    console.log("Employee ID passed to delete:", employee); // Debugging: Check the employee ID

    // First, fetch the employee's data from the database
    try {
      const employeeRef = ref(database, `EmployeesData/${employee}`);
      const employeeSnapshot = await get(employeeRef);

      if (employeeSnapshot.exists()) {
        const employeeData = employeeSnapshot.val();
        console.log("Employee data retrieved:", employeeData); // Debugging: Check the retrieved employee data

        // Get the cardNumber from the fetched employee data
        const cardToDelete = employeeData.cardNumber;
        console.log("Card number to delete:", cardToDelete); // Debugging: Check the card number

        await Swal.fire({
          title: "Are you sure?",
          text: "You won't be able to revert this!",
          icon: "warning",
          showCancelButton: true,
          confirmButtonColor: "#3085d6",
          cancelButtonColor: "#d33",
          confirmButtonText: "Yes, delete it!",
          allowOutsideClick: false,
        }).then(async (result) => {
          if (result.isConfirmed) {
            try {
              // Delete the employee data
              await remove(employeeRef);

              // If the employee has a card number, remove it from the card data
              if (cardToDelete) {
                await remove(ref(database, `Card/${cardToDelete}`));
              }

              // Show success message
              Swal.fire(
                "Deleted!",
                "The Employee data has been deleted.",
                "success"
              );
            } catch (error) {
              console.error("Error deleting employee:", error);
              Swal.fire("Error", "Failed to delete the employee.", "error");
            }
          }
        });
      } else {
        console.error("Employee not found in the database."); // Debugging: Log if employee not found
        Swal.fire("Error", "Employee not found.", "error");
      }
    } catch (error) {
      console.error("Error retrieving employee data:", error);
      Swal.fire("Error", "Failed to retrieve employee data.", "error");
    }
  };

  const handleUpdateCard = async (employee) => {
  // Fetch dynamic data from Firebase (Positions, Schedules)
  let positions = [];
  let schedules = [];
  try {
    positions = await fetchPositions(); // Adjust as needed
    schedules = await fetchSchedules(); // Adjust as needed
  } catch (error) {
    console.error("Error fetching data:", error);
    Swal.fire("Error", "Failed to fetch positions or schedules.", "error");
    return;
  }

  // Build dropdown options HTML strings
  const positionOptions = positions
    .map(
      (pos) =>
        `<option value="${pos.id}" ${
          pos.id === employee.positionId ? "selected" : ""
        }>${pos.postitle}</option>`
    )
    .join("");

  const scheduleOptions = schedules
    .map(
      (sch) =>
        `<option value="${sch.id}" ${
          sch.id === employee.scheduleId ? "selected" : ""
        }>${formatTime(sch.timeIn)} - ${formatTime(sch.timeOut)}</option>`
    )
    .join("");

  // Display the custom styled Swal modal
  const { value: formValues } = await MySwal.fire({
    title: "Employee Card Replacement",
    html: `

        <style>
    .swal2-popup {
      width: 800px !important;
      max-width: 90vw;
    }
  </style>
    <div class="swal-input-container">
      <div class="row" style="display:none;">
        <div class="col-6">
          <label class="swal-label" for="swal-input-firstname">Firstname</label>
          <input id="swal-input-firstname" class="swal-input" value="${
            employee.firstname
          }" placeholder="Firstname">
        </div>
        <div class="col-6">
          <label class="swal-label" for="swal-input-lastname">Lastname</label>
          <input id="swal-input-lastname" class="swal-input" value="${
            employee.lastname
          }" placeholder="Lastname">
        </div>
  
        <div class="col-6">
          <label class="swal-label" for="swal-input-gmail">Gmail</label>
          <input id="swal-input-gmail" class="swal-input" value="${
            employee.gmail
          }" placeholder="Gmail">
        </div>
        <div class="col-6">
          <label class="swal-label" for="swal-input-contact">Contact Info</label>
          <input id="swal-input-contact" class="swal-input" value="${
            employee.contactInfo
          }" placeholder="Contact Info">
        </div>
  
        <div class="col-6">
          <label class="swal-label" for="swal-input-birthdate">Birthdate</label>
          <input id="swal-input-birthdate" type="date" class="swal-input" value="${
            employee.birthdate
          }">
        </div>
        <div class="col-6">
          <label class="swal-label" for="swal-input-gender">Gender</label>
          <select id="swal-input-gender" class="swal-input">
            <option value="Female" ${
              employee.gender === "Female" ? "selected" : ""
            }>Female</option>
            <option value="Male" ${
              employee.gender === "Male" ? "selected" : ""
            }>Male</option>
          </select>
        </div>
  
        <div class="col-6">
          <label class="swal-label" for="swal-input-position">Position</label>
          <select id="swal-input-position" class="swal-input">
            <option value="">- Select Position -</option>
            ${positionOptions}
          </select>
        </div>
        <div class="col-6">
          <label class="swal-label" for="swal-input-schedule">Schedule</label>
          <select id="swal-input-schedule" class="swal-input">
            <option value="">- Select Schedule -</option>
            ${scheduleOptions}
          </select>
        </div>
  

        <div class="col-6">
          <label class="swal-label" for="swal-input-address">Address</label>
          <textarea id="swal-input-address" class="swal-input" placeholder="Address">${
            employee.address
          }</textarea>
        </div>
  
 
      
      </div>

      <div class="row">

        <div class="col-12">
          <label class="swal-label" for="swal-input-card" >Latest Card Number (${
            employee.cardNumber
          }) Please scan a new card for replacement</label>
          <input id="swal-input-card" class="swal-input" value="${
            employee.cardNumber
          }" disabled>
        </div>


        <div class="col-12">
          <label class="swal-label" for="swal-card-timestamp">Scanned Date & Time</label>
          <div id="swal-card-timestamp" style="margin-bottom:10px; font-size: 0.9rem; color: #555;"></div>
        </div>

      </div>
    </div>
  `,
    customClass: {
      popup: "custom-swal-popup-wide",
      title: "custom-swal-title",
      confirmButton: "custom-swal-confirm-btn",
      cancelButton: "custom-swal-cancel-btn",
      input: "swal-input",
    },

    focusConfirm: false,
    showCancelButton: true,
    allowOutsideClick: false,
    preConfirm: () => {
      return {
        firstname: document.getElementById("swal-input-firstname").value,
        lastname: document.getElementById("swal-input-lastname").value,
        gmail: document.getElementById("swal-input-gmail").value,
        address: document.getElementById("swal-input-address").value,
        birthdate: document.getElementById("swal-input-birthdate").value,
        contactInfo: document.getElementById("swal-input-contact").value,
        gender: document.getElementById("swal-input-gender").value,
        positionId: document.getElementById("swal-input-position").value,
        scheduleId: document.getElementById("swal-input-schedule").value,
        cardNumber: document.getElementById("swal-input-card").value,
      };
    },
    didOpen: async () => {
      const cardRef = ref(database, "CardScanned/CardInfo");
      // We need to wait for a new card scan
      await new Promise((resolve, reject) => {
        const unsubscribe = onValue(cardRef, (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const cardNumber = data.Card || "";
            document.getElementById("swal-input-card").value = cardNumber;
            if (data.InFormatted) {
              const utcDate = new Date(data.InFormatted);
              const phDate = new Date(utcDate.getTime());
              const year = phDate.getFullYear();
              const month = phDate.toLocaleString("en-PH", { month: "long" });
              const day = phDate.getDate();
              const hours = phDate.getHours();
              const minutes = String(phDate.getMinutes()).padStart(2, "0");
              const seconds = String(phDate.getSeconds()).padStart(2, "0");
              const ampm = hours >= 12 ? "PM" : "AM";
              const formattedTime = `${month} ${day}, ${year}, ${hours % 12 || 12}:${minutes}:${seconds} ${ampm}`;
              document.getElementById("swal-card-timestamp").innerText = "Scanned on: " + formattedTime;
            }
            resolve(); // Resolves when card data is available
          }
        });
      });
    },
    willClose: () => {
      const popup = MySwal.getPopup();
      if (popup && popup.unsubscribeCardListener) {
        popup.unsubscribeCardListener();
      }
    },
  });

  if (formValues) {
    try {
      // Update the employee data in Firebase
      await set(ref(database, `EmployeesData/${employee.id}`), formValues);

      const newCardData = {
        Card: formValues.cardNumber,
        EmployeeKey: employee.id,
        PreviousStamp: "-",
        Status: "TimeOut",
      };

      await set(ref(database, `Card/${formValues.cardNumber}`), newCardData);
      await remove(ref(database, `Card/${employee.cardNumber}`));
      const cardRefx= ref(database, `CardScanned/CardInfo`);

      await set(cardRefx, {
        Card: "",
        InDate: "",
        InDay: "",
        InDayOfWeek: "",
        InFormatted: "",
        InMonth: "",
        InTime: "",
        InTimeStamp: "",
        InType: "",
        InUnixTimeStamp: "",
        InYear: "",
        Status: "",
        CardScanned: "",
        CardInfo: "",
      });



      Swal.fire("Success", "Employee updated successfully!", "success");
    } catch (error) {
      Swal.fire("Error", "Failed to update employee.", "error");
      console.error("Error updating employee:", error);
    }
  }
  };

  return (
    <div>
      <AdminNavBar />
      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Employee</h1>
              </div>
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item">
                    <a href="#">Home</a>
                  </li>
                  <li className="breadcrumb-item active">Employee</li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        <section className="content">
          <div className="container-fluid">
            <div className="row">
              <div className="col-md-12">
                <div className="card">
                  <div className="card-header">
                    <button
                      className="btn btn-success"
                      onClick={handleAddEmployee}
                    >
                      <i class="fas fa-plus"></i> Add New Employee
                    </button>
                  </div>
                  <div className="card-body">
                  <div className="table-responsive">
                    <table
                      className="table table-bordered"
                      id="employees-table"
                    >
                      <thead>
                        <tr>
                          <th>Employee ID</th>
                          <th>Name</th>
                          <th>Card</th>
                          <th>Email</th>
                          <th>Position</th>
                          <th>Schedule</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody></tbody>
                    </table>
                  </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <AdminFooter />
    </div>
  );
};

export default AdminEmployee;
