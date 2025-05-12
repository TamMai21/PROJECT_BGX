import db from "../models";

const createNewRole = async (roles) => {
    try {
        let currentRole = await db.Role.findAll({
            attributes: ['url', 'description'],
            raw: true
        })

        //so sanh mang object Role trong db voi mang Obect Role truyen vao (roles), tra ve cac item Role co url khac voi url trong db
        // vi trong Role co thuoc tinh url nen dung some
        const persistDifferent = roles.filter(({ url: url1 }) => !currentRole.some(({ url: url2 }) => url1 === url2))
        if (persistDifferent.length === 0) {
            //neu ko tim thay su khac nhau (role muon them bi trung voi role co trong db)
            return {
                EM: 'Tạo không thành công vì bị trùng',
                EC: 0,
                DT: []
            }
        }
        await db.Role.bulkCreate(roles)
        return {
            EM: `Đã thêm mới ${persistDifferent.length} role.`,
            EC: 1,
            DT: []
        }
    } catch (error) {
        console.log('Error at createNewRole in roleServices: ', error)
        return {
            EM: 'Lỗi trong quá trình thêm',
            EC: -1,
            DT: []
        }
    }
}

const getAllRoles = async () => {
    try {
        let dataRole = await db.Role.findAll({
            order: [['id', 'DESC']]
        })
        if (dataRole) {
            return {
                EM: 'Getting all roles successfully',
                EC: 1,
                DT: dataRole
            }
        }
        else {
            return {
                EM: 'Getting all roles failed',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        console.log('Error at getAllRoles in roleServices: ', error)
        return {
            EM: 'Error while getting all roles',
            EC: -1,
            DT: []
        }
    }
}

const deleteRole = async (id) => {
    try {
        let roleToDelete = await db.Role.findOne({
            where: { id: id }
        })
        await roleToDelete.destroy()
        return {
            EM: 'Xóa thành công',
            EC: 1,
            DT: []
        }
    } catch (error) {
        console.log('Error at deleteRole: ', error)
        return {
            EM: 'Error while delete role',
            EC: -1,
            DT: []
        }
    }
}

const getRoleByGroup = async (id) => {
    try {
        if (!id) {
            return {
                EM: `Không tìm thấy`,
                EC: 0,
                DT: []
            }
        }

        let roles = await db.Group.findOne({
            where: { id: id },
            attributes: ["id", "name", "description"],
            include: {
                model: db.Role,
                attributes: ["id", "url", "description"],
                through: { attributes: [] } //sequelize belong to, truong hop nay dung cho 2 bang belong-to va sinh ra bang thu 3
            },
        })

        return {
            EM: `Get roles by group successfully`,
            EC: 1,
            DT: roles
        }
    } catch (error) {
        console.log('Error at getRoleByGroup in roleService at backend: ', error)
        return {
            EM: 'roleApiServices caught error',
            EC: -1,
            DT: []
        }
    }
}

const assignRoleToGroup = async (data) => {
    try {
        await db.Group_Role.destroy({
            where: { groupId: +data.groupId }
        })
        await db.Group_Role.bulkCreate(data.groupRoles)
        return {
            EM: 'Cấp quyền truy cập thành công.',
            EC: 1,
            DT: []
        }
    } catch (error) {
        console.log('Error at assignRoleToGroup in roleServices: ', error)
        return {
            EM: 'Lỗi cấp quyền',
            EC: -1,
            DT: []
        }
    }
}

module.exports = {
    createNewRole, getAllRoles, deleteRole, getRoleByGroup, assignRoleToGroup
}