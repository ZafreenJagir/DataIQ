
package com.dataiq.Backend.repository;

import com.dataiq.Backend.entity.ReviewDecision;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewDecisionRepository
        extends JpaRepository<ReviewDecision, String> {

    List<ReviewDecision> findByDataset_IdOrderByDecidedAtDesc(
            String datasetId
    );
}
