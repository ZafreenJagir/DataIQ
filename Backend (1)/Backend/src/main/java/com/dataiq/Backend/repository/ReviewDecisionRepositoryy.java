
package com.dataiq.Backend.repository;

import com.dataiq.Backend.entity.ReviewDecisionn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewDecisionRepositoryy
        extends JpaRepository<ReviewDecisionn, String> {

    List<ReviewDecisionn> findByDataset_IdOrderByDecidedAtDesc(
            String datasetId
    );
}
