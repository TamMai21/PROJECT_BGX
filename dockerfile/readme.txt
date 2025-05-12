nếu chưa có db thì nên chạy file db-all.yml, bỏ 2 file .yml còn lại ra chỗ khác
mở cmd chạy docker compose -p db-bgx up -d

nếu có MariaDB rồi thì giữ nguyên file redis.yml chạy docker compose -p redis-db-bgx -f redis.yml up -d

nếu ko cần dung tới máy quét thì ko cần chạy redis

TÉT CẾT NỐI
-MariaDB: kết nối bang tài khoản:	
		root - password12345, cổng 3307 hoặc cổng dc dịnh nghĩa trong file .yml
-Redis:
	mở cmd gõ: docker ps

thấy cái này
C:\Users\Tam>docker ps
CONTAINER ID   IMAGE     COMMAND                  CREATED          STATUS          PORTS                    NAMES
320c47046277   redis     "docker-entrypoint.s…"   59 seconds ago   Up 58 seconds   0.0.0.0:6379->6379/tcp   redis-server
c822cd595569   mariadb   "docker-entrypoint.s…"   10 months ago    Up 19 minutes   0.0.0.0:3307->3306/tcp   parking-management-db-db-1

rồi gõ tiếp	docker exec -it redis-server redis-cli	(tên trùng với NAMES của image redis)
ra 127.0.0.1:6379> rồi gõ tiếp: ping
ra PONG thì dung

ví dụ test redis:
C:\Users\Tam>docker ps
CONTAINER ID   IMAGE     COMMAND                  CREATED          STATUS          PORTS                    NAMES
320c47046277   redis     "docker-entrypoint.s…"   59 seconds ago   Up 58 seconds   0.0.0.0:6379->6379/tcp   redis-server
c822cd595569   mariadb   "docker-entrypoint.s…"   10 months ago    Up 19 minutes   0.0.0.0:3307->3306/tcp   parking-management-db-db-1

C:\Users\Tam>docker exec -it redis-server redis-cli
127.0.0.1:6379> ping
PONG
127.0.0.1:6379>