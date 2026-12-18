import jwt from 'jsonwebtoken'

// admin authentication middelware
const authAdmin = async (req,res,next) =>{
    try{
        // if token is generated then only this one is executed 
        const {atoken} = req.headers // therefore get the token first
        if(!atoken){                 // check the token is valid or not
            return res.json({success:false,message:"Not Autherized Login Again"})  
        }
        // if token is valid, then decode the token first
        const token_decode = jwt.verify(atoken,process.env.JWT_SECRET)
        // we check email and password is correct or not
        if(token_decode !== process.env.ADMIN_EMAIL + process.env.ADMIN_PASSWORD){
            return res.json({success:false,message:"Not Autherized Login Again"})
        }

        next()

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}

export default authAdmin