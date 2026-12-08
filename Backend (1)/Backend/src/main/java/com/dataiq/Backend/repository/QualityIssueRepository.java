
package com.dataiq.Backend.repository;

import com.dataiq.Backend.entity.QualityIssue;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QualityIssueRepository
        extends JpaRepository<QualityIssue, String> {

    List<QualityIssue> findByAssessment_IdOrderByRowNumberAsc(
            String assessmentId
    );

    long countByAssessment_Id(String assessmentId);
}
