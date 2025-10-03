package com.devteria.file.repository;

import com.devteria.file.entity.FileMnmt;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FileMgmtRepository extends MongoRepository<FileMnmt, String> {
}
