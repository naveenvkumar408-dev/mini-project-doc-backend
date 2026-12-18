import validator from 'validator'
import bcrypt from 'bcrypt'
import {v2 as cloudinary} from 'cloudinary'
import { json } from 'express'
import doctorModel from '../models/doctorModel.js'
import userModel from '../models/userModel.js'
import jwt from 'jsonwebtoken'
import appointmentModel from '../models/appointmentModel.js'

// api for adding doctor

const addDoctor = async (req,res) =>{

    try {
        const {name, email, password, speciality, degree, experience, about, fees, address} = req.body
        const imageFile = req.file // multer adds uploaded file info (name, path, etc.) into req.file when using upload.single('image')
        
        //checking for all data to add doctor
        if(!name || !email || !password || !speciality || !degree || !experience || !about || !fees || !address){
            return res.json({success:false,message:"Missing Details"})
        }

        // validating email format
        if(!validator.isEmail(email)){
           return res.json({success:false,message:"Please enter the valid email"}) 
        }

        // validating strong password
        if(password.length < 8){
            return res.json({success:false,message:"Please enter a strong password"})
        }

        //hashing doctor password
        const salt = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(password,salt)

        //upload image to cloudinary
        const imageUpload = await cloudinary.uploader.upload(imageFile.path, {resource_type:"image"})
        const imageUrl = imageUpload.secure_url

        const doctorData = {
            name,
            email,
            image:imageUrl,
            password:hashedPassword,
            speciality,
            degree,
            experience,
            about,
            fees,
            address:JSON.parse(address),
            date:Date.now()
        }

        const newDoctor = new doctorModel(doctorData)
        await newDoctor.save()

        res.json({success:true,message:"Doctor Added"})
    } catch(error){
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

// API for admin login

const loginAdmin = async (req,res) =>{
    try{
        //checking if admin email or password is correct or not
        const {email,password} = req.body

        if(email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD){
            // is it true we create token and it is valid for some time 
            const token = jwt.sign(email+password,process.env.JWT_SECRET)
            res.json({success:true,token})
            //now admin can login to the admin dashboard
        } else {
            res.json({success:false,message:"invalid credentials"})
        }

    }catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}

// api to get all doctors list for admin panel

const allDoctors = async (req,res) =>{
    try {
      
        const doctors = await doctorModel.find({}).select('-password')
        res.json({success:true,doctors})
        
    } catch (error) {
       console.log(error)
       res.json({success:false,message:error.message}) 
    }
}

// api to get all appointment list

const appointmentsAdmin = async (req,res) =>{

    try {
        
        const appointments = await appointmentModel.find({}) // it will fetch all appointments

        res.json({success:true,appointments})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) 
    }

}

// api to get dashboard stats for admin panel can be added here

const adminDashboard = async (req,res) =>{

    try {
        
        const doctors = await doctorModel.find({})
        const users = await userModel.find({})
        const appointments = await appointmentModel.find({})

        const dashData = {
            doctors : doctors.length,
            appointments : appointments.length,
            patients : users.length,
            latestappointments : appointments.reverse().slice(0,5) // latest 5 appointments
        }

        res.json({success:true,dashData})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) 
    }

} 

// api to cancel appointment

const appointmentCancel = async (req,res) =>{

    try {
        
        const {appointmentId} = req.body //getting userdata and appointmentdata from user

        const appointmentData = await appointmentModel.findById(appointmentId) // fetching the appointment details by appointment_id

        await appointmentModel.findByIdAndUpdate(appointmentId,{cancelled:true}) // we update the cancelled property in databse to true
        // when cancelled:true then that slot can be show for other users
        // in doctors collection slots_booked on that sloted time array value is delete then only slots can be visiable

        // releasing doctors slot
        const {docId,slotDate,slotTime} = appointmentData // we get doctor data in appointments collection 

        const doctorData = await doctorModel.findById(docId) // we select the docId which user taken appointment

        let slots_booked = doctorData.slots_booked // in that we store the slots_booked data in variable

        slots_booked[slotDate] = slots_booked[slotDate].filter(e=> e !== slotTime) // we fetch on that date on that particular time

        await doctorModel.findByIdAndUpdate(docId, {slots_booked}) // then we updated slots provided to user

        res.json({success:true,message:'Appointment Cancelled'})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) //server error
    }

}
// api to delete doctor

const deleteDoctor = async (req, res) => {
    try {
        const { docId } = req.body;

        if (!docId) {
            return res.json({ success: false, message: "Doctor ID missing" });
        }

        // delete doctor from DB
        const deletedDoctor = await doctorModel.findByIdAndDelete(docId);

        if (!deletedDoctor) {
            return res.json({ success: false, message: "Doctor not found" });
        }

        res.json({ success: true, message: "Doctor deleted successfully" });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
};


export {addDoctor,loginAdmin,allDoctors,appointmentsAdmin,adminDashboard,appointmentCancel,deleteDoctor}