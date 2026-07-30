-- MySQL dump 10.13  Distrib 8.0.19, for Win64 (x86_64)
--
-- Host: localhost    Database: DatabaseParking2
-- ------------------------------------------------------
-- Server version	12.0.2-MariaDB-ubu2404

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `Ewallet`
--

DROP TABLE IF EXISTS `Ewallet`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Ewallet` (
  `ewalletId` bigint(20) NOT NULL AUTO_INCREMENT,
  `balance` bigint(20) DEFAULT NULL,
  `lastTransactionDate` datetime DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `securityCode` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`ewalletId`)
) ENGINE=InnoDB AUTO_INCREMENT=126 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Ewallet`
--

LOCK TABLES `Ewallet` WRITE;
/*!40000 ALTER TABLE `Ewallet` DISABLE KEYS */;
INSERT INTO `Ewallet` VALUES (2,9000000,'2024-07-10 00:00:00','Active','123','12345','2024-07-10 00:00:00','2024-07-10 00:00:00'),(13,50000,'2024-07-26 08:41:40','Active','123','$2b$10$OCG.oPGoniXKi//SC0NfiuHo7qkPRYK0I0cUMwhbaaEAK/SJrWd3O','2024-07-26 08:41:40','2024-07-26 08:41:40'),(23,50000,'2024-07-30 08:56:07','Active','123','$2b$10$c41hi6ZIHNCTLQr/H.4ecOUmRIhYKIrxGHzQX3ptG0EL6p4bi40aa','2024-07-30 08:56:07','2024-07-30 08:56:07'),(101,3410000,'2026-07-28 04:56:40','Active','565','$2b$10$dUw4X2.YlkrzDFWWDyt2pejN0EubI/xxm9DD4jJ5.USNX5qpMwEai','2024-08-05 01:08:17','2026-07-28 10:08:57'),(107,540000,'2024-09-16 10:37:48','Active','123','$2b$10$WUynwN9qL2Ne1b9me8nQsOlBv03u0eCwqm8EUP8GiJWuqNXL/WyRS','2024-09-16 10:37:48','2026-07-28 08:57:37'),(108,50000,'2024-09-24 02:04:39','Active','123','$2b$10$blQXEi2X.BdTQgE7.WH4c.DhIzDkKq6E6x0X7RK0SnTGYVssD.TzG','2024-09-24 02:04:39','2024-09-24 02:04:39'),(109,50000,'2024-09-24 02:10:51','Active','123','$2b$10$blQXEi2X.BdTQgE7.WH4c.DhIzDkKq6E6x0X7RK0SnTGYVssD.TzG','2024-09-24 02:10:51','2024-09-24 02:10:51'),(110,50000,'2024-09-24 02:12:14','Active','123','$2b$10$blQXEi2X.BdTQgE7.WH4c.DhIzDkKq6E6x0X7RK0SnTGYVssD.TzG','2024-09-24 02:12:14','2024-09-24 02:12:14'),(111,50000,'2024-09-24 02:14:18','Active','123','$2b$10$blQXEi2X.BdTQgE7.WH4c.DhIzDkKq6E6x0X7RK0SnTGYVssD.TzG','2024-09-24 02:14:18','2024-09-24 02:14:18'),(112,936000,'2024-12-19 07:06:28','Active','123','$2b$10$LDbayYk2sPCtoNiHh6eWbO3b3pgdGXUBkYd4ERytufp1jleLgA7sC','2024-12-19 07:06:28','2026-07-30 16:11:12'),(113,50000,'2024-12-19 07:10:34','Active','123','$2b$10$jUVNo1OikwPmnjBNAS6StOZIulccKhh7k8pFfM1ztdHrc1X5PweV.','2024-12-19 07:10:34','2024-12-19 07:10:34'),(114,423000,'2025-03-18 04:13:54','Active','123','$2b$10$AMi2PBxERzMtv1oStMFDF.Exse52sMiAts9XGQVOLUUoS9Z9dXja6','2025-03-18 04:13:54','2025-09-03 04:55:12'),(115,50000,'2025-08-27 03:52:45','Active','123','$2b$10$Z7GcSyubV1gA.nXgY/c3DeuSFweGP7DNydVc2tlfgmy4dCbzHVAuy','2025-08-27 03:52:45','2025-08-27 03:52:45'),(116,46000,'2025-08-29 10:36:07','Active','123','...','2025-08-29 10:36:07','2025-09-05 07:32:24'),(117,60000,'2025-08-29 10:37:17','Active','123','...','2025-08-29 10:37:17','2026-07-28 09:39:46'),(118,50000,'2025-08-29 10:40:02','Active','123','...','2025-08-29 10:40:02','2025-08-29 10:40:02'),(119,50000,'2025-08-29 10:40:55','Active','123','...','2025-08-29 10:40:55','2025-08-29 10:40:55'),(120,19792000,'2025-09-01 03:15:29','Active','123','...','2025-09-01 03:15:29','2025-09-06 01:12:57'),(121,250000,'2025-09-05 04:49:31','Active','123','...','2025-09-05 04:49:31','2025-09-05 07:32:24'),(122,42000,'2025-09-05 04:50:17','Active','123','...','2025-09-05 04:50:17','2025-09-05 06:34:21'),(123,42000,'2025-09-05 04:50:50','Active','123','...','2025-09-05 04:50:50','2025-09-05 06:38:39'),(124,46000,'2025-09-05 04:51:23','Active','123','...','2025-09-05 04:51:23','2025-09-05 04:53:56'),(125,50000,'2025-09-05 04:51:23','Active','123','...','2025-09-05 04:51:23','2025-09-05 04:51:23');
/*!40000 ALTER TABLE `Ewallet` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Group`
--

DROP TABLE IF EXISTS `Group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Group` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Group`
--

LOCK TABLES `Group` WRITE;
/*!40000 ALTER TABLE `Group` DISABLE KEYS */;
INSERT INTO `Group` VALUES (1,'Client','Người sử dụng dịch vụ giữ xe','2024-07-09 00:00:00','2024-07-09 00:00:00'),(2,'Admin','Quản trị viên','2024-07-10 00:00:00','2024-07-10 00:00:00'),(3,'Employee','Nhân viên phụ trách','2024-07-12 00:00:00','2024-07-12 00:00:00');
/*!40000 ALTER TABLE `Group` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Group_Role`
--

DROP TABLE IF EXISTS `Group_Role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Group_Role` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `groupId` bigint(20) NOT NULL,
  `roleId` bigint(20) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `groupId` (`groupId`),
  KEY `roleId` (`roleId`),
  CONSTRAINT `Group_Role_ibfk_1` FOREIGN KEY (`groupId`) REFERENCES `Group` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `Group_Role_ibfk_2` FOREIGN KEY (`roleId`) REFERENCES `Role` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=64 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Group_Role`
--

LOCK TABLES `Group_Role` WRITE;
/*!40000 ALTER TABLE `Group_Role` DISABLE KEYS */;
INSERT INTO `Group_Role` VALUES (1,1,1,'2024-07-09 00:00:00','2024-07-09 00:00:00'),(2,2,2,'2024-07-10 00:00:00','2024-07-10 00:00:00'),(3,3,3,'2024-07-12 00:00:00','2024-07-12 00:00:00'),(4,1,3,'2024-07-12 00:00:00','2024-07-12 00:00:00'),(5,3,1,'2024-07-12 00:00:00','2024-07-12 00:00:00'),(6,1,4,'2024-07-15 00:00:00','2024-07-15 00:00:00'),(7,2,4,'2024-07-15 00:00:00','2024-07-15 00:00:00'),(8,3,4,'2024-07-15 00:00:00','2024-07-15 00:00:00'),(9,1,5,'2024-07-22 00:00:00','2024-07-22 00:00:00'),(10,2,6,'2024-07-23 00:00:00','2024-07-23 00:00:00'),(11,2,7,'2024-07-25 00:00:00','2024-07-25 00:00:00'),(12,2,8,'2024-07-25 00:00:00','2024-07-25 00:00:00'),(13,2,9,'2024-07-25 00:00:00','2024-07-25 00:00:00'),(14,2,10,'2024-07-26 00:00:00','2024-07-26 00:00:00'),(15,2,11,'2024-07-27 00:00:00','2024-07-27 00:00:00'),(16,2,12,'2024-07-27 00:00:00','2024-07-27 00:00:00'),(17,2,13,'2024-07-27 00:00:00','2024-07-27 00:00:00'),(18,2,14,'2024-07-28 00:00:00','2024-07-28 00:00:00'),(21,2,17,'2024-07-31 00:00:00','2024-07-31 00:00:00'),(22,2,18,'2024-07-31 00:00:00','2024-07-31 00:00:00'),(25,2,15,'2024-08-05 10:22:14','2024-08-05 10:22:16'),(26,2,16,'2024-08-05 11:22:29','2024-08-05 10:22:38'),(27,3,21,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(28,3,22,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(29,3,23,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(30,3,24,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(31,3,25,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(32,3,26,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(33,3,27,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(34,3,28,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(35,3,29,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(36,3,30,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(37,3,31,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(38,3,32,'2024-08-05 10:25:43','2024-08-05 10:25:46'),(39,3,5,'2024-08-06 20:34:57','2024-08-06 20:35:01'),(40,1,33,'2024-08-06 20:35:38','2024-08-06 20:35:45'),(41,3,33,'2024-08-06 20:35:53','2024-08-06 20:35:56'),(42,1,34,'2024-08-13 07:32:27','2024-08-13 07:32:30'),(43,1,35,'2024-08-13 07:59:04','2024-08-13 07:59:06'),(44,1,36,'2024-08-13 09:21:10','2024-08-13 09:21:13'),(45,1,37,'2024-08-18 14:41:05','2024-08-18 14:41:08'),(46,2,37,'2024-08-18 14:41:18','2024-08-18 14:41:21'),(47,3,37,'2024-08-18 14:41:29','2024-08-18 14:41:31'),(49,2,39,'2024-09-16 05:47:37','2024-09-16 17:47:44'),(50,1,40,'2025-04-21 09:42:42','2025-04-21 09:42:49'),(51,1,41,'2025-04-21 09:42:42','2025-04-21 09:42:49'),(52,1,42,'2025-04-21 09:42:42','2025-04-21 09:42:49'),(53,1,43,'2025-04-21 09:42:42','2025-04-21 09:42:49'),(54,1,44,'2025-04-21 09:42:42','2025-04-21 09:42:49'),(55,1,45,'2025-04-21 09:42:42','2025-04-21 09:42:49'),(56,3,46,'2025-04-21 09:42:49','2025-04-21 09:42:49'),(57,3,47,'2025-04-21 09:42:49','2025-04-21 09:42:49'),(58,3,48,'2025-04-21 09:42:49','2025-04-21 09:42:49'),(59,1,49,'2024-07-10 00:00:00','2024-07-10 00:00:00'),(60,3,49,'2024-07-10 00:00:00','2024-07-10 00:00:00'),(61,3,50,'2024-07-10 00:00:00','2024-07-10 00:00:00'),(62,1,50,'2024-07-10 00:00:00','2024-07-10 00:00:00'),(63,1,51,'2024-07-10 00:00:00','2024-07-10 00:00:00');
/*!40000 ALTER TABLE `Group_Role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ParkingLot`
--

DROP TABLE IF EXISTS `ParkingLot`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ParkingLot` (
  `parkingLotId` bigint(20) NOT NULL AUTO_INCREMENT,
  `capacity` int(11) DEFAULT NULL,
  `parkingLotName` varchar(255) DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`parkingLotId`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ParkingLot`
--

LOCK TABLES `ParkingLot` WRITE;
/*!40000 ALTER TABLE `ParkingLot` DISABLE KEYS */;
INSERT INTO `ParkingLot` VALUES (1,495,'VL','Còn trống','Bãi xe  nhà V (bên trái)','2024-07-09 00:00:00','2024-08-20 08:07:21'),(2,498,'VR','Còn trống','Bãi xe nhà V (bên phải)','2024-08-01 00:00:00','2024-08-13 07:21:19'),(3,500,'GL','Empty','Bãi xe trung tâm (bên trái)','2024-08-01 00:00:00','2024-08-01 00:00:00'),(4,500,'GR','Empty','Bãi xe trung tâm (bên phải)','2024-08-01 00:00:00','2024-08-01 00:00:00'),(5,500,'BL','Empty','Bãi xe ở dưới hầm trung tâm (bên trái)','2024-08-01 00:00:00','2024-08-01 00:00:00'),(6,500,'BR','Empty','Bãi xe ở dưới hầm trung tâm (bên phải)','2024-08-01 00:00:00','2024-08-01 00:00:00'),(7,500,'G1L','Empty','Bãi xe ở trên hầm trung tâm (bên trái)','2024-08-01 00:00:00','2024-08-01 00:00:00'),(8,500,'G1R','Empty','Bãi xe ở trên hầm trung tâm (bên phải)','2024-08-01 00:00:00','2024-08-01 00:00:00'),(9,2002,'T','Còn trống','Bãi xe sân thượng','2024-08-01 00:00:00','2025-01-06 03:33:37');
/*!40000 ALTER TABLE `ParkingLot` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `Role`
--

DROP TABLE IF EXISTS `Role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `Role` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `url` varchar(255) DEFAULT NULL,
  `description` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=52 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `Role`
--

LOCK TABLES `Role` WRITE;
/*!40000 ALTER TABLE `Role` DISABLE KEYS */;
INSERT INTO `Role` VALUES (1,'/user/infomation','xem thông tin người dùng','2024-07-09 00:00:00','2024-07-09 00:00:00'),(2,'/admin/infomation','xem thông tin quản trị viên','2024-07-10 00:00:00','2024-07-10 00:00:00'),(3,'/user/homepage','trang chủ người dùng','2024-07-12 00:00:00','2024-07-12 00:00:00'),(4,'/account','authenticate','2024-07-15 00:00:00','2024-07-15 00:00:00'),(5,'/user/updateInfo','người dùng tự cập nhật thông tin ','2024-07-22 00:00:00','2024-07-22 00:00:00'),(6,'/admin/updateAdminInfo','admin tự cập nhật thông tin','2024-07-23 00:00:00','2024-07-23 00:00:00'),(7,'/admin/listUser','admin lấy danh sách toàn bộ người dùng','2024-07-25 00:00:00','2024-07-25 00:00:00'),(8,'/admin/addAUser','admin thêm mới 1 người dùng','2024-07-25 00:00:00','2024-07-25 00:00:00'),(9,'/admin/addListUsers','admin thêm danh sách nhiều người dùng','2024-07-25 00:00:00','2024-07-25 00:00:00'),(10,'/admin/user/infomation','quản trị viên xem thông tin người dùng','2024-07-26 00:00:00','2024-07-26 00:00:00'),(11,'/admin/updateUserInfo','qtv cập nhật thông tin người dùng','2024-07-27 00:00:00','2024-07-27 00:00:00'),(12,'/admin/delete/list-user','qtv xóa nhiều người dùng 1 lúc','2024-07-27 00:00:00','2024-07-27 00:00:00'),(13,'/admin/delete/user/','qtv xóa 1 người dùng','2024-07-27 00:00:00','2024-07-27 00:00:00'),(14,'/admin/user/find/','qtv tìm kiếm thông qua mã','2024-07-28 00:00:00','2024-07-28 00:00:00'),(15,'/admin/addEmployee','qtv thên nhân viên','2024-07-31 00:00:00','2024-07-31 00:00:00'),(16,'/admin/addListEmployees','qtv thêm danh sách nhân viên','2024-07-31 00:00:00','2024-07-31 00:00:00'),(17,'/admin/listEmployee','admin lấy danh sách toàn bộ nhân viên','2024-07-31 00:00:00','2024-07-31 00:00:00'),(18,'/admin/listparkinglot/read','qtv lấy thông tin các bãi giữ','2024-07-31 00:00:00','2024-07-31 00:00:00'),(21,'/employee/manager/','nv lấy thông tin người dùng từ xe','2024-08-05 10:10:15','2024-08-05 10:10:20'),(22,'/employee/getInforEmployee/','nv lấy thông tin bãi giữ xe do ....','2024-08-05 10:11:18','2024-08-05 10:11:21'),(23,'/employee/addTicket/','nv thêm ....','2024-08-05 10:11:37','2024-08-05 10:11:42'),(24,'/employee/updateTicketAndUser/','nv update...','2024-08-05 10:12:04','2024-08-05 10:12:07'),(25,'/employee/addTicketMongo/','nv update ticket omongo...','2024-08-05 10:15:59','2024-08-05 10:16:03'),(26,'/employee/updateTicketAndUserMongo/','nv.....','2024-08-05 10:16:31','2024-08-05 10:16:35'),(27,'/employee/getAllTicket/','nv get ticket...','2024-08-05 10:16:58','2024-08-05 10:17:00'),(28,'/employee/getAllTicketInArea/','nv get all ticket area...','2024-08-05 10:17:35','2024-08-05 10:17:39'),(29,'/employee/getAllTicketOutArea/','nv get all ticket out are..','2024-08-05 10:19:01','2024-08-05 10:19:03'),(30,'/employee/getTicketByLicensePlate/','nv get ticket by license..','2024-08-05 10:19:26','2024-08-05 10:19:30'),(31,'/employee/getTicketByLicensePlateInArea/','nv get ticket by license plate..','2024-08-05 10:19:26','2024-08-05 10:19:30'),(32,'/employee/getTicketByLicensePlateOutArea/','nv get ticket out by license plate..','2024-08-05 10:19:26','2024-08-05 10:19:30'),(33,'/user/updatePassword','nguoi dung sua mat khau','2024-08-06 20:33:56','2024-08-06 20:33:59'),(34,'/user/findTicketInPeriodOfTime','người dùng xem lịch sử ra vào trong 1 khoảng thời gian','2024-08-13 07:31:54','2024-08-13 07:31:57'),(35,'/user/getAllParkingLots','lấy danh sách các khu giữ xe','2024-08-13 07:58:41','2024-08-13 07:58:44'),(36,'/user/getAllTicketUser/','nguoi dung xem toan bo thong tin lich su','2024-08-13 09:20:54','2024-08-13 09:20:58'),(37,'/forgotPassword','quên mật khẩu','2024-08-18 14:40:22','2024-08-18 14:40:32'),(38,'/verifyEmail','xác nhận email','2024-08-19 12:40:35','2024-08-19 12:40:37'),(39,'/admin/user/getAvatar','quản trị viên xem ảnh người dùng','2024-09-16 17:47:10','2024-09-16 17:47:12'),(40,'/user/updateUserBalance','cap nhat so du','2025-04-21 09:42:06','2025-04-21 09:42:13'),(41,'/user/transferEwalletUser','trang chuyen tien','2025-04-21 09:42:06','2025-04-21 09:42:13'),(42,'/user/checkAccountExist','kiem tra tai khoan co ton tai','2025-04-21 09:42:06','2025-04-21 09:42:13'),(43,'/user/transfer','trang chuyen tien','2025-04-21 09:42:06','2025-04-21 09:42:13'),(44,'/user/checkPassword','kiem tra mat khau cua nguoi dung','2025-04-21 09:42:06','2025-04-21 09:42:13'),(45,'/user/deductEwallet','thanh toan phi gui xe','2025-04-21 09:42:06','2025-04-21 09:42:13'),(46,'/employee/handleSaveInOutHistory/','nhan vien luu lich su ra vao','2024-08-05 10:17:35','2024-08-05 10:17:35'),(47,'/parking-lot/','lay bai xe theo ma','2024-08-05 10:17:35','2024-08-05 10:17:35'),(48,'/parking-lot/change-slot','cap nhat suc chua','2024-08-05 10:17:35','2024-08-05 10:17:35'),(49,'/user-vehicles','nguoi dung xem danh sach xe','2024-07-10 00:00:00','2024-07-10 00:00:00'),(50,'/register-vehicle','dang ky ptien','2024-08-05 10:17:35','2024-08-05 10:17:35'),(51,'/user/transactions','lay danh sach giao dich theo ma tk','2024-08-05 10:17:35','2024-08-05 10:17:35');
/*!40000 ALTER TABLE `Role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `SequelizeMeta`
--

DROP TABLE IF EXISTS `SequelizeMeta`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `SequelizeMeta` (
  `name` varchar(255) NOT NULL,
  PRIMARY KEY (`name`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `SequelizeMeta`
--

LOCK TABLES `SequelizeMeta` WRITE;
/*!40000 ALTER TABLE `SequelizeMeta` DISABLE KEYS */;
INSERT INTO `SequelizeMeta` VALUES ('1-create-group.js'),('2-create-role.js'),('3-create-group-role.js'),('4-create-parking-lot.js'),('5-create-ewallet.js'),('6-create-user.js'),('7-create-user-account.js');
/*!40000 ALTER TABLE `SequelizeMeta` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `User`
--

DROP TABLE IF EXISTS `User`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `User` (
  `userId` bigint(20) NOT NULL AUTO_INCREMENT,
  `userCode` varchar(255) NOT NULL,
  `rfidCard` varchar(50) DEFAULT NULL,
  `groupId` bigint(20) DEFAULT NULL,
  `parkingLotId` bigint(20) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`userId`),
  UNIQUE KEY `userCode` (`userCode`),
  KEY `groupId` (`groupId`),
  KEY `parkingLotId` (`parkingLotId`),
  CONSTRAINT `User_ibfk_1` FOREIGN KEY (`groupId`) REFERENCES `Group` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `User_ibfk_2` FOREIGN KEY (`parkingLotId`) REFERENCES `ParkingLot` (`parkingLotId`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=129 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `User`
--

LOCK TABLES `User` WRITE;
/*!40000 ALTER TABLE `User` DISABLE KEYS */;
INSERT INTO `User` VALUES (6,'22222222',NULL,2,NULL,'2024-07-10 00:00:00','2024-07-25 03:18:40'),(104,'F464DE00',NULL,1,NULL,'2024-08-05 01:08:17','2024-08-05 01:08:17'),(111,'21212121',NULL,1,NULL,'2024-09-16 10:37:48','2024-09-16 10:37:48'),(112,'NV000001',NULL,3,9,'2024-09-24 02:04:39','2024-09-24 02:04:39'),(113,'NV000002',NULL,3,1,'2024-09-24 02:10:51','2024-09-24 02:10:51'),(114,'NV000003',NULL,3,1,'2024-09-24 02:12:14','2024-09-24 02:12:14'),(115,'NV000004',NULL,3,1,'2024-09-24 02:14:18','2024-09-24 02:14:18'),(116,'22222231','F464DE00',1,NULL,'2024-12-19 07:06:28','2024-12-19 07:06:28'),(117,'NV000005',NULL,3,5,'2024-12-19 07:10:34','2024-12-19 07:10:34'),(118,'20000000',NULL,1,NULL,'2025-03-18 04:13:54','2025-03-18 04:13:54'),(119,'NV000007',NULL,3,3,'2025-08-27 03:52:45','2025-08-27 03:52:45'),(120,'21222222',NULL,1,NULL,'2025-08-29 10:36:07','2025-08-29 10:36:07'),(121,'23223542',NULL,1,NULL,'2025-08-29 10:37:17','2025-08-29 10:37:17'),(122,'20021235',NULL,1,NULL,'2025-08-29 10:40:02','2025-08-29 10:40:02'),(123,'23287521',NULL,1,NULL,'2025-08-29 10:40:55','2025-08-29 10:40:55'),(125,'5D54C101',NULL,1,NULL,'2025-09-05 04:49:31','2025-09-05 04:49:31'),(126,'35A1EE73',NULL,1,NULL,'2025-09-05 04:50:17','2025-09-05 04:50:17'),(127,'95727773',NULL,1,NULL,'2025-09-05 04:50:50','2025-09-05 04:50:50'),(128,'3B64F2D4',NULL,1,NULL,'2025-09-05 04:51:23','2025-09-05 04:51:23');
/*!40000 ALTER TABLE `User` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `UserAccount`
--

DROP TABLE IF EXISTS `UserAccount`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `UserAccount` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `userCode` varchar(255) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `ewalletId` bigint(20) DEFAULT NULL,
  `userId` bigint(20) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `userCode` (`userCode`),
  KEY `ewalletId` (`ewalletId`),
  KEY `userId` (`userId`),
  CONSTRAINT `UserAccount_ibfk_1` FOREIGN KEY (`ewalletId`) REFERENCES `Ewallet` (`ewalletId`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `UserAccount_ibfk_2` FOREIGN KEY (`userId`) REFERENCES `User` (`userId`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=124 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `UserAccount`
--

LOCK TABLES `UserAccount` WRITE;
/*!40000 ALTER TABLE `UserAccount` DISABLE KEYS */;
INSERT INTO `UserAccount` VALUES (2,'22222222','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',2,6,'2024-07-10 00:00:00','2024-08-05 02:06:48'),(104,'20000001','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',101,104,'2024-08-05 01:08:17','2024-08-06 15:07:45'),(106,'21212121','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',107,111,'2024-09-16 10:37:48','2024-09-16 10:37:48'),(107,'NV000001','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',108,112,'2024-09-24 02:04:40','2024-09-24 02:04:40'),(108,'NV000002','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',109,113,'2024-09-24 02:10:51','2024-09-24 02:10:51'),(109,'NV000003','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',110,114,'2024-09-24 02:12:14','2024-09-24 02:12:14'),(110,'NV000004','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',111,115,'2024-09-24 02:14:18','2024-09-24 02:14:18'),(111,'22222231','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',112,116,'2024-12-19 07:06:28','2024-12-19 07:06:28'),(112,'NV000005','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',113,117,'2024-12-19 07:10:34','2024-12-19 07:10:34'),(113,'20000000','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',114,118,'2025-03-18 04:13:54','2025-03-18 04:13:54'),(114,'NV000007','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',115,119,'2025-08-27 03:52:45','2025-08-27 03:52:45'),(115,'21222222','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',116,120,'2025-08-29 10:36:07','2025-08-29 10:36:07'),(116,'23223542','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',117,121,'2025-08-29 10:37:17','2025-08-29 10:37:17'),(117,'20021235','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',118,122,'2025-08-29 10:40:02','2025-08-29 10:40:02'),(118,'23287521','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',119,123,'2025-08-29 10:40:55','2025-08-29 10:40:55'),(120,'5D54C101','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',121,125,'2025-09-05 04:49:31','2025-09-05 04:49:31'),(121,'35A1EE73','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',122,126,'2025-09-05 04:50:17','2025-09-05 04:50:17'),(122,'95727773','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',123,127,'2025-09-05 04:50:50','2025-09-05 04:50:50'),(123,'3B64F2D4','$2a$10$TGJ25fVR9gcen9cwa8d0bOeJFhLSLIO6jn2jdN.7gzInATcGFYGWW',124,128,'2025-09-05 04:51:23','2025-09-05 04:51:23');
/*!40000 ALTER TABLE `UserAccount` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'DatabaseParking2'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-07-30 23:36:05
