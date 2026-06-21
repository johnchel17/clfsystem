import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import withReactContent from "sweetalert2-react-content";
import {
  ref,
  push,
  set,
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
  import { get } from "../services/FirebaseService";
  import { useNavigate } from "react-router-dom";


const MySwal = withReactContent(Swal);

const AdminSchedules = () => {

  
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


  
  const showTimePickerSwal = async () => {
    let timeIn = "12:00 AM";
    let timeOut = "12:00 AM";

    MySwal.fire({
      title: "Select Time",
      html: `
        <div style="display: flex; flex-direction: column; align-items: center;">
          <label style="margin-bottom: 5px;">Time In</label>
          <input id="time-in" class="swal2-input" type="time" style="width: 80%;">
          <label style="margin-top: 10px; margin-bottom: 5px;">Time Out</label>
          <input id="time-out" class="swal2-input" type="time" style="width: 80%;">
        </div>
      `,
      customClass: {
        popup: "custom-swal-popup",
        title: "custom-swal-title",
        confirmButton: "custom-swal-confirm-btn",
        cancelButton: "custom-swal-cancel-btn",
        input: "swal-input",
      },
      showCancelButton: true,
      confirmButtonText: "Save",
      allowOutsideClick: false,
      didOpen: () => {
        const timeInInput = document.getElementById("time-in");
        const timeOutInput = document.getElementById("time-out");

        timeInInput.value = timeIn;
        timeOutInput.value = timeOut;

        timeInInput.addEventListener(
          "change",
          (e) => (timeIn = e.target.value)
        );
        timeOutInput.addEventListener(
          "change",
          (e) => (timeOut = e.target.value)
        );
      },
      preConfirm: () => {
        return { timeIn, timeOut };
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const newScheduleRef = ref(database, "SchedulesData");
          const newScheduleId = push(newScheduleRef).key;

          await set(ref(database, `SchedulesData/${newScheduleId}`), {
            timeIn: result.value.timeIn,
            timeOut: result.value.timeOut,
          });

          Swal.fire("Added!", "The schedule has been added.", "success");
        } catch (error) {
          Swal.fire("Error!", "Failed to save data.", "error");
          console.error("Firebase Error:", error);
        }
      }
    });
  };
  const [schedules, setSchedules] = useState([]);

  useEffect(() => {
    // Fetch categories from Firebase
    const Scheduleref = ref(database, "SchedulesData");
    const unsubscribeSchedule = onValue(Scheduleref, (snapshot) => {
      const data = snapshot.val();
      const LoadedSchedules = data
        ? Object.entries(data).map(([key, value]) => ({ id: key, ...value }))
        : [];
        setSchedules(LoadedSchedules);
    });

    return () => {
      unsubscribeSchedule();
    };
  }, []);

  useEffect(() => {
    // Initialize DataTable after products are updated
    if (schedules.length > 0) {
      const table = new DataTable("#schedules-table", {
        data: {
          headings: ["Time In", "Time Out", "Action"],
          data: schedules.map((schedule) => [
            `<p>${formatTime(schedule.timeIn)}</p>`,
            `<p>${formatTime(schedule.timeOut)}</p>`,
            ` 
                <button onclick="window.updateSchedule('${schedule.id}')" class="btn btn-primary"><i class="fas fa-pen"></i> Edit</button>
                <button onclick="window.deleteSchedule('${schedule.id}')" class="btn btn-danger"><i class="fas fa-trash"></i> Delete</button>
                `,
          ]),
        },
        perPage: 10,
      });

      // Assign deleteProduct and updateProduct functions to window object
      window.deleteSchedule = handleDeleteSchedule;
      window.updateSchedule = (id) => {
        const schedule = schedules.find((p) => p.id === id);
        if (schedule) {
          handleUpdateSchedule(schedule);
        }
      };

      return () => {
        table.destroy();
      };
    }
  }, [schedules]);

  const formatTime = (time) => {
    const [hours, minutes] = time.split(":");
    const date = new Date();
    date.setHours(parseInt(hours, 10), parseInt(minutes, 10));
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  };


  const handleUpdateSchedule = async (schedule) => {
    const { value: formValues } = await MySwal.fire({
      title: "Update Schedule",
      html: `
        <div style="display: flex; flex-direction: column; align-items: center;">
          <label style="margin-bottom: 5px;">Time In</label>
          <input id="time-in" class="swal2-input" type="time" style="width: 80%;" value="${schedule.timeIn}">
          <label style="margin-top: 10px; margin-bottom: 5px;">Time Out</label>
          <input id="time-out" class="swal2-input" type="time" style="width: 80%;" value="${schedule.timeOut}">
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Update",
      allowOutsideClick: false,
      preConfirm: () => {
        const timeIn = document.getElementById("time-in").value;
        const timeOut = document.getElementById("time-out").value;
        return { timeIn, timeOut };
      },
    });
  
    if (formValues) {
      try {
        await update(ref(database, `SchedulesData/${schedule.id}`), {
          timeIn: formValues.timeIn,
          timeOut: formValues.timeOut,
        });
  
        Swal.fire("Updated!", "The schedule has been updated.", "success");
      } catch (error) {
        Swal.fire("Error!", "Failed to update schedule.", "error");
        console.error("Firebase Error:", error);
      }
    }
  };
  
  const handleDeleteSchedule = async (id) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it!",
      cancelButtonText: "Cancel",
      allowOutsideClick: false,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await remove(ref(database, `SchedulesData/${id}`));
          Swal.fire("Deleted!", "The schedule has been deleted.", "success");
        } catch (error) {
          Swal.fire("Error!", "Failed to delete schedule.", "error");
          console.error("Firebase Error:", error);
        }
      }
    });
  };
  

  return (
    <div>
      <AdminNavBar />
      <div className="content-wrapper">
        <section className="content-header">
          <div className="container-fluid">
            <div className="row mb-2">
              <div className="col-sm-6">
                <h1 className="m-0">Schedules</h1>
              </div>
              <div className="col-sm-6">
                <ol className="breadcrumb float-sm-right">
                  <li className="breadcrumb-item">
                    <a href="#">Home</a>
                  </li>
                  <li className="breadcrumb-item active">Schedule</li>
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
                        onClick={showTimePickerSwal}
                      >
                        <i class="fas fa-plus"></i> Add New Schedule
                      </button>
                    </div>
                    <div className="card-body">
                    <div className="table-responsive">
                      <table
                        className="table table-bordered"
                        id="schedules-table"
                      >
                        <thead>
                          <tr>
                            <th>Time In</th>
                            <th>Time Out</th>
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

export default AdminSchedules;
