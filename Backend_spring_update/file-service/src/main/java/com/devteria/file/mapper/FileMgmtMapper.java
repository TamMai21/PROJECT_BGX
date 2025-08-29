package com.devteria.file.mapper;

import com.devteria.file.entity.FileMnmt;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface FileMgmtMapper {
    @Mapping(target = "id", source = "name")
    FileMnmt toFileMnmt(com.devteria.file.dto.FileInfo fileInfo);
}
