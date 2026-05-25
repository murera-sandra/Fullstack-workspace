import jsonwebtoken from 'jsonwebtoken';
export default function tokenGenerater(user){
    const token = jsonwebtoken.sign({id:user._id},process.env.JWT_SECRET,{
        expiresIn:"1d"
    });
    return token;
}