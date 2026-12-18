import jwt from 'jsonwebtoken'

// doctor authentication middelware
const authDoctor = async (req,res,next) =>{
    try{
        // if token is generated then only this one is executed 
        const {dtoken} = req.headers // therefore get the token first
        if(!dtoken){                 // check the token is valid or not
            return res.json({success:false,message:"Not Autherized Login Again"})  
        }
        // if token is valid, then decode the token first
        const token_decode = jwt.verify(dtoken,process.env.JWT_SECRET)

        // when we docode we get one object from usercontroller.js by this const token = jwt.sign({id:doc._id},process.env.JWT_SECRET)
        // NOTE: We should NOT assign userId to req.body here because in GET requests,
        // req.body is undefined (GET requests don't have a body).
        // Doing req.body.docId = ... will cause: "Cannot set properties of undefined".
        // Instead, we store it in req.docId, which is always safe to access.
        req.docId = token_decode.id
        
        // If req.body exists (in POST, after multer), attach userId there too
        if (req.body) {
            req.body.docId = token_decode.id;
        }

        next()

    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}

export default authDoctor