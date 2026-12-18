import validator from 'validator'
import bcrypt from 'bcrypt'
import userModel from '../models/userModel.js'
import jwt from 'jsonwebtoken'
import {v2 as cloudinary} from 'cloudinary'
import doctorModel from '../models/doctorModel.js'
import appointmentModel from '../models/appointmentModel.js'
//api to register user

const registerUser = async (req,res) =>{

    try {
        
        const {name, email, password} = req.body

        if (!name || !password || !email) {
            return res.json({success:false,message:"Missing Details"}) //if user con't provide required data then it is executed
        }

        if (!validator.isEmail(email)) {
            return res.json({success:false,message:"Enter a valid email"}) //check if user provide valid email or not
        }

        if (password.length < 8) {
            return res.json({success:false,message:"Enter a strong password"})
        }

        //we have to encrypt the user password for security reason
        //hashing the user password using bcrypt
        const salt = await bcrypt.genSalt(10) //it genarates random char,numbers,special char
        const hashedPassword = await bcrypt.hash(password,salt) //we mix the user password with salt, this will becomes secure password

        const userData = {
            name,
            email, //only one account is created for one email
            password : hashedPassword //we do not store the original password insted of we store the hashedPassword
        }
        //we have to save these data in database

        const newUser = new userModel(userData) //creating new user in database by using userData
        const user = await newUser.save() //we have to save the details in database by using .save()
        //then it will genarate id for the new user, by using this we have to create one token

        const token = jwt.sign({id:user._id},process.env.JWT_SECRET) //it will create one token, which is given to user 
        //throught this token only user can login
        res.json({success:true,token})
        //{
        //  "success": true,
        //  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4Zjc1M2FiYmNiYmYxYWI1ZWI0OWY5ZSIsImlhdCI6MTc2MTAzOTI3NX0.oeFCRe0j6rKdBgPZKcdLipYZG5-vnHrOlnp91nwKtIs"
        //}

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
        //{ 
        //  "success": false,
        //  "message": "E11000 duplicate key error collection: prescripto.users index: email_1 dup key: { email: \"navi@gmail.com\" }"
        //}
    }

}

// api for user login
// if user have alrady account then login is provided

const loginUser = async (req,res) => {

    try {
        
        const {email,password} = req.body //get the email and password
        const user = await userModel.findOne({email}) // find the email of the user 
       
        // if the user entered email is not found then execute this

        if (!user) {
           return res.json({success:false,message:"User does not exist"})
        }

        const isMatch = await bcrypt.compare(password,user.password) // compare present user enterd password with registered password

        if (isMatch) { //check the password, if user enter correct password
            const token = jwt.sign({id:user._id},process.env.JWT_SECRET) 
            res.json({success:true,token}) // if it is match provide token
        } else {
            res.json({success:false,message:"Invalid Credentials"})
        }

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) //server error
    }

}

// api to get user profile data

const getProfile = async (req,res) => {

    try {
        
        const userId = req.userId
        const userData = await userModel.findById(userId).select('-password')  // we find the user in database by id with excluding the password

        res.json({success:true,userData}) //we create one seperate collection for user

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) //server error
    }

}

// api to update user profile

const updateProfile = async (req,res) => {

    try {
        
        const {userId, name, phone, address, dob, gender} = req.body
        const imageFile = req.file // multer adds uploaded file info (name, path, etc.) into req.file when using upload.single('image')

        if (!name || !phone || !dob || !address || !gender ) { // any of these data is missing we send one message for user
            return res.json({success:false,message:"Data Missing"})
        }
        //it will update by finding userId provided
        await userModel.findByIdAndUpdate(userId,{name,phone,address:JSON.parse(address),dob,gender})

        if (imageFile) {
            
            // upload image to cloudinary
            const imageUpload = await cloudinary.uploader.upload(imageFile.path,{resource_type:'image'})
            const imageURL = imageUpload.secure_url

            await userModel.findByIdAndUpdate(userId,{image:imageURL})
        }

        res.json({success:true,message:'Profile Updated'})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) //server error
    }

}

// api to book apointment

const bookAppointment = async (req,res) =>{

    try {
        // userId for which user is booking, docTd for which doctors appointment are user booking, sloDate for which date user is booking, slotTime for what time user is booking
        // these data is collected from user to store in the database
        const {userId, docId, slotDate, slotTime} = req.body 

        const docData = await doctorModel.findById(docId).select('-password') // we get doctor data by excluding doctor password

        // check if doctor is available for booking or not
        if (!docData.available) { // if doctor is not available
            return res.json({success:false,message:'Doctor not available'})
        }

        // if doctor is available
        let slots_booked = docData.slots_booked 

        // which are all users booked for that doctor, we get copy of that and stored in slots_booked variable then checking for slots availability

        if (slots_booked[slotDate]) { // check if doctor is availble on that date or not
            if (slots_booked[slotDate].includes(slotTime)) { // check if doctor avilable on that particular time on that date or not
                return res.json({success:false,message:'Slot not available'}) // if slots available or not
            } else {
                slots_booked[slotDate].push(slotTime) // if available push that data to slots_booked:{type: Object, default:{}}
            }
        } else { // if nobody booked on that date we show this
            slots_booked[slotDate] = []
            slots_booked[slotDate].push(slotTime)
        }

        const userData = await userModel.findById(userId).select('-password')

        delete docData.slots_booked // we don't need history of booked slots for the user

        const appointmentData = { // we collecting the appointment details to store in databse afterwords we show to that particular doctor in frontend
            userId,
            docId,
            userData,
            docData,
            amount:docData.fees, 
            slotTime,
            slotDate,
            date: Date.now()
        }

        const newAppointment = new appointmentModel(appointmentData)
        await newAppointment.save()

        // save new slots data in docData
        await doctorModel.findByIdAndUpdate(docId,{slots_booked}) // for the doctor can see new booked data

        res.json({success:true,message:"Appointment Booked"})

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) //server error
    }

}

// api to get user appointments for frontend my-appointments page

const listAppointment = async (req,res) =>{

    try {
        
        const userId = req.userId // first we get user id
        const appointments = await appointmentModel.find({userId})

        res.json({success:true,appointments}) // if the user is authorized then we show thw appointments

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) //server error
    }

}

// api to cancel appointment

const cancelAppointment = async (req,res) =>{

    try {
        
        const {userId, appointmentId} = req.body //getting userdata and appointmentdata from user

        const appointmentData = await appointmentModel.findById(appointmentId) // fetching the appointment details by appointment_id

        // verify appointment user
        if (appointmentData.userId != userId) {// check if that appointment is belongs to autherized user or not
            return res.json({success:false,message:'Unauthorized action'})
        }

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

export {registerUser,loginUser,getProfile,updateProfile,bookAppointment,listAppointment,cancelAppointment}