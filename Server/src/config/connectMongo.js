import mongoose from "mongoose";

export default async()=>{
    try{
        const username = encodeURIComponent(process.env.MONGO_ROOT_USERNAME || 'root')
        const password = encodeURIComponent(process.env.MONGO_ROOT_PASSWORD || '')
        const host = process.env.MONGO_HOST || 'mongodb'
        const port = process.env.MONGO_PORT || '27017'
        const database = process.env.MONGO_DATABASE || 'DatabaseParking2'
        const uri = process.env.DBADMIN || `mongodb://${username}:${password}@${host}:${port}/${database}?authSource=admin`

        const con = await mongoose.connect(uri, {
            
        })

        if(con != null)
            console.log(`MongoDB connected :${con.connection.name}`)
        else{
            console.log(`MongoDB not connected`)
        }
    }
    catch(err){
        console.log(`Connect to database failed. Error: ${err}`)
    }
}
