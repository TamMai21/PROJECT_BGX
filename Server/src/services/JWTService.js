import db from '../models/index'

const getGroupWithRoles = async (user) => {
    //tim group va role cua user
    let role = await db.Group.findOne({
        // where: {id: user.groupId},
        // attributes: ["id", "name", "description"],
        // includes:{
        //     model: db.Role,
        //     attributes: ["id", "url", "description"],
        //     through: {attributes: []}   //dùng cho 2 bảng đc liên kết vs nhau bằng sequelize bằng 1 bảng trung gian
        // }
        where: { id: user.groupId },
        attributes: ["id", "name", "description"],
        include: {
            model: db.Role,
            attributes: ["id", "url", "description"],
            through: { attributes: [] } //sequelize belong to, truong hop nay dung cho 2 bang belong-to va sinh ra bang thu 3
        },
    })
    return role ? role : {}
}

module.exports = {
    getGroupWithRoles
}