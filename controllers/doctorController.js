// adding functionality on availability doctor

import doctorModel from "../models/doctorModel.js"  //note that schemas defined files should be improted along with extention .js
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import appointmentModel from "../models/appointmentModel.js"

const changeAvailability = async (req,res) => {

    try {
        
        const {docId} = req.body  //fetching data by using id 

        const docData = await doctorModel.findById(docId)
        //by using findByIdAndUpdate method we change the avalibility !docData.available means false
        //available is defined as boolean type in doctorModel
        await doctorModel.findByIdAndUpdate(docId,{available: !docData.available}) 
        res.json({success:true, message: "Availability Changed"})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}

//hear we actually convey when admin can changes in doctor model that impact on the user(pateint) interface
const doctorList = async (req,res) => {
    try {
        
        const doctors = await doctorModel.find({}).select(['-password','-email']) //user can't see doctors email and password 
        //note that when we exclude any property define like -password '-'
        res.json({success:true,doctors})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}

//api for doctor login

const loginDoctor = async (req,res) => { //api for doctor login

    try {
        
        const {email,password} = req.body //fetching email and password from req.body
        const doctor = await doctorModel.findOne({email}) //finding doctor by email

        if(!doctor){
            return res.json({success:false,message:"Invalid credentials"}) //if doctor not found, return invalid credentials
        }//if doctor found, compare password
        
        const isMatch = await bcrypt.compare(password,doctor.password) //comparing password with hashed password

        if(isMatch){
            const token = jwt.sign({id:doctor._id},process.env.JWT_SECRET) //creating token valid for some time
            res.json({success:true,token}) //if credentials are valid, send token to doctor
        } else {
            res.json({success:false,message:"Invalid credentials"}) //if password doesn't match, return invalid credentials
        }

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}

//api to get doctor list for user interface

const appointmentsDoctor = async (req,res) => {

    try {
        
        const docId = req.docId //fetching docId from req.body
        const appointments = await appointmentModel.find({docId}) // it will fetch all appointments for that doctor

        res.json({success:true,appointments}) //sending appointments to doctor

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}

// api to mark appointment as completed for doctor panel

const appointmentCompleted = async (req,res) => {

    try {
        
        const { appointmentId } = req.body;  // remove docId here
        const docId = req.docId;             // take from authDoctor middleware

        const appointmentData = await appointmentModel.findById(appointmentId) //finding appointment by id

        if(appointmentData && appointmentData.docId === docId){//checking if appointment exists and belongs to the doctor

            await appointmentModel.findByIdAndUpdate(appointmentId,{isCompleted:true}) //updating status to completed
            return res.json({success:true,message:"Appointment completed"}) //sending success message

        } else {
            return res.json({success:false,message:"Appointment not found"}) //if appointment not found, return error message
        }


    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}

// api to get dashboard data for doctor panel 

const doctorDashboard = async (req,res) => {

    try {
        
        const docId = req.docId //fetching docId from req.body
        const appointments = await appointmentModel.find({docId}) // it will fetch all appointments for that doctor

        let earnings = 0; // Initialize earnings

        appointments.map((item)=>{ //iterating through all appointments

            if(item.isCompleted || item.payment){ //checking if appointment is completed or payment is done
                earnings += item.amount; //adding amount to earnings, defined in appointment model
            }

        })

        let patients = [] //array to store unique patient ids

        appointments.map((item)=>{ //iterating through all appointments

            if(!patients.includes(item.userId)){//checking if patient id is already in the array
                patients.push(item.userId) //adding unique patient ids to the array
            }
        })

        const dashData = {//object to store dashboard data
            earnings,
            appointments: appointments.length,
            patients: patients.length,
            latestAppointments: appointments.reverse().slice(0,5) //getting latest 5 appointments
        }

        res.json({success:true,dashData}) //sending appointments to doctor

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}

// api to get doctor profile for doctor panel

const doctorProfile = async (req,res) =>{

    try {
        
        const docId = req.docId //fetching docId from req.body
        const profileData = await doctorModel.findById(docId).select(['-password']) //fetching doctor profile data excluding password

        res.json({success:true,profileData}) //sending profile data to doctor

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}

// api to update doctor profile for doctor panel

const updateDoctorProfile = async (req,res) =>{

    try {
        
        const {docId, fees, address, available } = req.body //fetching data from req.body

        await doctorModel.findByIdAndUpdate(docId,{fees,address,available}) //updating doctor profile data

        res.json({success:true,message:"Profile updated successfully"}) //sending success message to doctor

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }

}


export {
    changeAvailability,
    doctorList,
    loginDoctor,
    appointmentsDoctor,
    appointmentCompleted,
    doctorDashboard,
    doctorProfile,
    updateDoctorProfile,
}