
package com.dataiq.Backend.repository;

import com.dataiq.Backend.entity.QualityAssessment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QualityAssessmentRepository
        extends JpaRepository<QualityAssessment, String> {

    List<QualityAssessment> findByDatasetIdOrderByAssessedAtDesc(
            String datasetId
    );
}
