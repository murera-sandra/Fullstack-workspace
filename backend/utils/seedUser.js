import User from "../models/User.js";
export default async function seedUser() {
    try{
        const email = "user1@g.com";
        const legacyUser = await User.findOne({ email: " user@g.com" });
        if (legacyUser) {
            legacyUser.email = email;
            await legacyUser.save();
            console.log("Legacy seeded user email normalized");
            return;
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log("User already exists");
            return;
        }
        const user = new User({
            username: "test1",
            email,
            password: "test"
        });
        await user.save();
        console.log("User seeded successfully");
    }catch(error){
        console.error("Error seeding user", error);

    }

}
