USE sevabhavi_sanstha;
GO

BEGIN TRANSACTION;
BEGIN TRY

    -- 1. Add sort_order column to areas if it does not exist
    IF COL_LENGTH('dbo.areas', 'sort_order') IS NULL
    BEGIN
        ALTER TABLE dbo.areas ADD sort_order INT NULL;
    END

    -- 2. Resolve Taluka IDs for Mandangad and Dapoli
    DECLARE @mandangadId INT = (SELECT TOP 1 id FROM dbo.talukas WHERE LOWER(name_en) = 'mandangad' OR name_mr = N'मंडणगड');
    DECLARE @dapoliId INT = (SELECT TOP 1 id FROM dbo.talukas WHERE LOWER(name_en) = 'dapoli' OR name_mr = N'दापोली');

    IF @mandangadId IS NULL
        RAISERROR(N'Taluka मंडणगड (Mandangad) not found in dbo.talukas.', 16, 1);
    IF @dapoliId IS NULL
        RAISERROR(N'Taluka दापोली (Dapoli) not found in dbo.talukas.', 16, 1);

    -- 3. Stage all 109 Mandangad + 175 Dapoli villages
    DECLARE @Villages TABLE (
        taluka_id INT NOT NULL,
        sort_order INT NOT NULL,
        name_mr NVARCHAR(150) NOT NULL
    );

    -- Mandangad (109)
    INSERT INTO @Villages (taluka_id, sort_order, name_mr) VALUES
    (@mandangadId, 1, N'अडखळ'),
    (@mandangadId, 2, N'अडखळवण'),
    (@mandangadId, 3, N'आंबडवे'),
    (@mandangadId, 4, N'आंबवली'),
    (@mandangadId, 5, N'आंबवणे बु.'),
    (@mandangadId, 6, N'आंबवणे खु.'),
    (@mandangadId, 7, N'असावले'),
    (@mandangadId, 8, N'आटले'),
    (@mandangadId, 9, N'बहिरवली'),
    (@mandangadId, 10, N'बामणघर'),
    (@mandangadId, 11, N'बाणकोट'),
    (@mandangadId, 12, N'भामघर'),
    (@mandangadId, 13, N'भिंगळोली'),
    (@mandangadId, 14, N'भोळवली'),
    (@mandangadId, 15, N'बोरघर'),
    (@mandangadId, 16, N'बोरखत'),
    (@mandangadId, 17, N'बुरी'),
    (@mandangadId, 18, N'चिंचघर'),
    (@mandangadId, 19, N'चिंचाळी'),
    (@mandangadId, 20, N'दाभट'),
    (@mandangadId, 21, N'दहागाव'),
    (@mandangadId, 22, N'दहिंबे'),
    (@mandangadId, 23, N'दंडनगरी'),
    (@mandangadId, 24, N'दत्तनगर'),
    (@mandangadId, 25, N'देव्हारे'),
    (@mandangadId, 26, N'धामणी'),
    (@mandangadId, 27, N'धनगर'),
    (@mandangadId, 28, N'धुत्रोली'),
    (@mandangadId, 29, N'दुधेरे'),
    (@mandangadId, 30, N'गवळवाडी'),
    (@mandangadId, 31, N'घराडी'),
    (@mandangadId, 32, N'घोसाळे'),
    (@mandangadId, 33, N'घुमरी'),
    (@mandangadId, 34, N'गोठे'),
    (@mandangadId, 35, N'गोवेले'),
    (@mandangadId, 36, N'गोवळ'),
    (@mandangadId, 37, N'गुडेघर'),
    (@mandangadId, 38, N'इस्लामपूर'),
    (@mandangadId, 39, N'जांभूळनगर'),
    (@mandangadId, 40, N'जावळे'),
    (@mandangadId, 41, N'कादवण'),
    (@mandangadId, 42, N'कळकवणे'),
    (@mandangadId, 43, N'कांटे'),
    (@mandangadId, 44, N'केळवत'),
    (@mandangadId, 45, N'केंगवळ'),
    (@mandangadId, 46, N'केरिल'),
    (@mandangadId, 47, N'किंजळघर'),
    (@mandangadId, 48, N'कोंडगाव'),
    (@mandangadId, 49, N'कोन्हवली'),
    (@mandangadId, 50, N'कोंझर'),
    (@mandangadId, 51, N'कुडुक बु.'),
    (@mandangadId, 52, N'कुडुक खु.'),
    (@mandangadId, 53, N'कुंबळे'),
    (@mandangadId, 54, N'कुंभार्ली'),
    (@mandangadId, 55, N'लाटवण'),
    (@mandangadId, 56, N'लोकरण'),
    (@mandangadId, 57, N'माहू'),
    (@mandangadId, 58, N'मंडणगड'),
    (@mandangadId, 59, N'म्हाप्रळ'),
    (@mandangadId, 60, N'मुरादपूर'),
    (@mandangadId, 61, N'नारायणनगर'),
    (@mandangadId, 62, N'नारगोली'),
    (@mandangadId, 63, N'नायणे'),
    (@mandangadId, 64, N'निगडी'),
    (@mandangadId, 65, N'पाचरळ'),
    (@mandangadId, 66, N'पडवे'),
    (@mandangadId, 67, N'पालवणी'),
    (@mandangadId, 68, N'पाले'),
    (@mandangadId, 69, N'पालघर'),
    (@mandangadId, 70, N'पंदेरी'),
    (@mandangadId, 71, N'पन्हाळी बु.'),
    (@mandangadId, 72, N'पन्हाळी खु.'),
    (@mandangadId, 73, N'पाट'),
    (@mandangadId, 74, N'पेवे'),
    (@mandangadId, 75, N'पिंपळगाव'),
    (@mandangadId, 76, N'पिंपळोली'),
    (@mandangadId, 77, N'रानवली'),
    (@mandangadId, 78, N'सडे'),
    (@mandangadId, 79, N'साखरी'),
    (@mandangadId, 80, N'सावरी'),
    (@mandangadId, 81, N'शेडवई'),
    (@mandangadId, 82, N'शेनाळे'),
    (@mandangadId, 83, N'शेवरे'),
    (@mandangadId, 84, N'शिगवण'),
    (@mandangadId, 85, N'शिपोळे'),
    (@mandangadId, 86, N'शिपोळे बंदर'),
    (@mandangadId, 87, N'शिरगाव'),
    (@mandangadId, 88, N'सोवेली'),
    (@mandangadId, 89, N'सुर्ले'),
    (@mandangadId, 90, N'टाकवली'),
    (@mandangadId, 91, N'टाकेडे'),
    (@mandangadId, 92, N'तळेघर'),
    (@mandangadId, 93, N'ताम्हाणे'),
    (@mandangadId, 94, N'तेरडी'),
    (@mandangadId, 95, N'तिडे'),
    (@mandangadId, 96, N'तोंडली'),
    (@mandangadId, 97, N'तुळशी'),
    (@mandangadId, 98, N'उंबरशेत'),
    (@mandangadId, 99, N'उमरोली'),
    (@mandangadId, 100, N'उन्हवरे'),
    (@mandangadId, 101, N'वडवली'),
    (@mandangadId, 102, N'वाकवली'),
    (@mandangadId, 103, N'वाल्मिकीनगर'),
    (@mandangadId, 104, N'वाळोते'),
    (@mandangadId, 105, N'वेळास'),
    (@mandangadId, 106, N'वेरळ तर्फ नातू'),
    (@mandangadId, 107, N'वेरळ तर्फे वेसवी'),
    (@mandangadId, 108, N'वेसवी'),
    (@mandangadId, 109, N'विन्हे');

    -- Dapoli (175)
    INSERT INTO @Villages (taluka_id, sort_order, name_mr) VALUES
    (@dapoliId, 1, N'आडे'),
    (@dapoliId, 2, N'अडखळ'),
    (@dapoliId, 3, N'आगरवायंगणी'),
    (@dapoliId, 4, N'आघारी'),
    (@dapoliId, 5, N'आंबवली बु.'),
    (@dapoliId, 6, N'आंबवली खु.'),
    (@dapoliId, 7, N'आंजर्ले'),
    (@dapoliId, 8, N'आपटी'),
    (@dapoliId, 9, N'असोंड'),
    (@dapoliId, 10, N'आसूद'),
    (@dapoliId, 11, N'आतगाव'),
    (@dapoliId, 12, N'आवाशी'),
    (@dapoliId, 13, N'बांधतिवरे'),
    (@dapoliId, 14, N'भडवळे'),
    (@dapoliId, 15, N'भांगर'),
    (@dapoliId, 16, N'भातघर'),
    (@dapoliId, 17, N'भाटी'),
    (@dapoliId, 18, N'भोमडी'),
    (@dapoliId, 19, N'भोपण'),
    (@dapoliId, 20, N'बोंडिवली'),
    (@dapoliId, 21, N'बोरघर'),
    (@dapoliId, 22, N'बोरिवली'),
    (@dapoliId, 23, N'बोरथळ'),
    (@dapoliId, 24, N'ब्राह्मणवाडी'),
    (@dapoliId, 25, N'बुरोंडी'),
    (@dapoliId, 26, N'चंडिकानगर'),
    (@dapoliId, 27, N'चांदिवणे'),
    (@dapoliId, 28, N'चंद्रनगर'),
    (@dapoliId, 29, N'चिखलगाव'),
    (@dapoliId, 30, N'चिंचाळी'),
    (@dapoliId, 31, N'दाभिळ'),
    (@dapoliId, 32, N'दाभोळ'),
    (@dapoliId, 33, N'दळखण'),
    (@dapoliId, 34, N'दमामे'),
    (@dapoliId, 35, N'देगाव'),
    (@dapoliId, 36, N'देहेण'),
    (@dapoliId, 37, N'देर्दे'),
    (@dapoliId, 38, N'देवके'),
    (@dapoliId, 39, N'ढांकोली'),
    (@dapoliId, 40, N'दौली'),
    (@dapoliId, 41, N'डॉ. इक्बालनगर'),
    (@dapoliId, 42, N'दुमदेव'),
    (@dapoliId, 43, N'गणपतीपुळे'),
    (@dapoliId, 44, N'गावतळे'),
    (@dapoliId, 45, N'गव्हे'),
    (@dapoliId, 46, N'गवराई'),
    (@dapoliId, 47, N'गिम्हवणे'),
    (@dapoliId, 48, N'गुडघे'),
    (@dapoliId, 49, N'हर्णे'),
    (@dapoliId, 50, N'हातीप'),
    (@dapoliId, 51, N'इळणे'),
    (@dapoliId, 52, N'इनामपांगारी'),
    (@dapoliId, 53, N'जालगाव'),
    (@dapoliId, 54, N'जामगे'),
    (@dapoliId, 55, N'जुईकर मोहल्ला'),
    (@dapoliId, 56, N'कादिवली'),
    (@dapoliId, 57, N'कळंबट'),
    (@dapoliId, 58, N'कलानगर'),
    (@dapoliId, 59, N'काळकी'),
    (@dapoliId, 60, N'कांगवई'),
    (@dapoliId, 61, N'करजगाव'),
    (@dapoliId, 62, N'करंजाळी'),
    (@dapoliId, 63, N'करंजाणी'),
    (@dapoliId, 64, N'कर्दे'),
    (@dapoliId, 65, N'कात्रण'),
    (@dapoliId, 66, N'कवडोली'),
    (@dapoliId, 67, N'केळशी'),
    (@dapoliId, 68, N'केळील'),
    (@dapoliId, 69, N'खरवते'),
    (@dapoliId, 70, N'खेर्डी'),
    (@dapoliId, 71, N'किन्हळ'),
    (@dapoliId, 72, N'कोळबांद्रे'),
    (@dapoliId, 73, N'कोळथरे'),
    (@dapoliId, 74, N'कोंढे'),
    (@dapoliId, 75, N'कोंगळे'),
    (@dapoliId, 76, N'कुडावळे'),
    (@dapoliId, 77, N'कुंभवे'),
    (@dapoliId, 78, N'लाडघर'),
    (@dapoliId, 79, N'लोणवडी'),
    (@dapoliId, 80, N'महाळुंगे'),
    (@dapoliId, 81, N'महामायनगर'),
    (@dapoliId, 82, N'माळे'),
    (@dapoliId, 83, N'माळवी'),
    (@dapoliId, 84, N'मांदिवली'),
    (@dapoliId, 85, N'माथेगुजर'),
    (@dapoliId, 86, N'माटवण'),
    (@dapoliId, 87, N'मौजे दापोली'),
    (@dapoliId, 88, N'मुगीज'),
    (@dapoliId, 89, N'मुर्डी'),
    (@dapoliId, 90, N'मुरुड'),
    (@dapoliId, 91, N'नांटे'),
    (@dapoliId, 92, N'नारगोली'),
    (@dapoliId, 93, N'नवसे'),
    (@dapoliId, 94, N'नवशी'),
    (@dapoliId, 95, N'नवानगर'),
    (@dapoliId, 96, N'निगडे'),
    (@dapoliId, 97, N'ओळगाव'),
    (@dapoliId, 98, N'ओणनवसे'),
    (@dapoliId, 99, N'ओणी'),
    (@dapoliId, 100, N'पाचवली'),
    (@dapoliId, 101, N'पडले'),
    (@dapoliId, 102, N'पालगड'),
    (@dapoliId, 103, N'पंचनदी'),
    (@dapoliId, 104, N'पंदेरी'),
    (@dapoliId, 105, N'पंढरी'),
    (@dapoliId, 106, N'पांगारी तर्फ हवेली'),
    (@dapoliId, 107, N'पन्हाळेकाजी'),
    (@dapoliId, 108, N'पावनळ'),
    (@dapoliId, 109, N'फणसू'),
    (@dapoliId, 110, N'फरारे'),
    (@dapoliId, 111, N'पिचडोली'),
    (@dapoliId, 112, N'पिसई'),
    (@dapoliId, 113, N'पोफळवणे'),
    (@dapoliId, 114, N'राजापूर'),
    (@dapoliId, 115, N'रावतोळी'),
    (@dapoliId, 116, N'रेवली'),
    (@dapoliId, 117, N'रोवले'),
    (@dapoliId, 118, N'रुखी'),
    (@dapoliId, 119, N'सडवली'),
    (@dapoliId, 120, N'सडवे'),
    (@dapoliId, 121, N'साहिलनगर'),
    (@dapoliId, 122, N'साखळोली'),
    (@dapoliId, 123, N'साकुर्डे'),
    (@dapoliId, 124, N'साल्दुरे'),
    (@dapoliId, 125, N'समशेर अली नगर'),
    (@dapoliId, 126, N'सारंग'),
    (@dapoliId, 127, N'सातांबा'),
    (@dapoliId, 128, N'सातेरे तर्फ हवेली'),
    (@dapoliId, 129, N'सातेरे तर्फ नातू'),
    (@dapoliId, 130, N'शिरवणे'),
    (@dapoliId, 131, N'शिर्दे'),
    (@dapoliId, 132, N'शिरखळ'),
    (@dapoliId, 133, N'शिरसाडी'),
    (@dapoliId, 134, N'शिरसेश्वर'),
    (@dapoliId, 135, N'शिरशिंगे'),
    (@dapoliId, 136, N'शिरसोली'),
    (@dapoliId, 137, N'शीतलनगर'),
    (@dapoliId, 138, N'शिवाजीनगर (आडे)'),
    (@dapoliId, 139, N'शिवाजीनगर (गिम्हवणे)'),
    (@dapoliId, 140, N'शिवाजीनगर (साखळोली)'),
    (@dapoliId, 141, N'शिवनारी'),
    (@dapoliId, 142, N'सोंडेघर'),
    (@dapoliId, 143, N'सोवेली'),
    (@dapoliId, 144, N'सुकोंडी'),
    (@dapoliId, 145, N'ताडाचाकोंड'),
    (@dapoliId, 146, N'ताडील'),
    (@dapoliId, 147, N'तळसुरे'),
    (@dapoliId, 148, N'तामसतीर्थ'),
    (@dapoliId, 149, N'तामोंड'),
    (@dapoliId, 150, N'टांगर'),
    (@dapoliId, 151, N'तेलेश्वरनगर'),
    (@dapoliId, 152, N'तेरेवायंगणी'),
    (@dapoliId, 153, N'टेटवली'),
    (@dapoliId, 154, N'तुरवडे'),
    (@dapoliId, 155, N'उंबरघर'),
    (@dapoliId, 156, N'उंबर्ले'),
    (@dapoliId, 157, N'उंबरशेत'),
    (@dapoliId, 158, N'उन्हवरे'),
    (@dapoliId, 159, N'उर्फी'),
    (@dapoliId, 160, N'उसगाव'),
    (@dapoliId, 161, N'उटंबर'),
    (@dapoliId, 162, N'वडवली'),
    (@dapoliId, 163, N'वणंद'),
    (@dapoliId, 164, N'वणौशी तर्फ नातू'),
    (@dapoliId, 165, N'वणौशी तर्फ पंचनदी'),
    (@dapoliId, 166, N'वेळवी'),
    (@dapoliId, 167, N'विरसई'),
    (@dapoliId, 168, N'विसापूर'),
    (@dapoliId, 169, N'विश्रांतीनगर'),
    (@dapoliId, 170, N'वाघवे'),
    (@dapoliId, 171, N'वाघिवणे'),
    (@dapoliId, 172, N'वाकवली'),
    (@dapoliId, 173, N'वळणे'),
    (@dapoliId, 174, N'वणझोळी'),
    (@dapoliId, 175, N'वावघर');

    -- 4. Deactivate old village rows for Mandangad/Dapoli not in the new lists (do not delete)
    UPDATE a
    SET a.is_active = 0
    FROM dbo.areas a
    WHERE a.taluka_id IN (@mandangadId, @dapoliId)
      AND NOT EXISTS (
          SELECT 1 FROM @Villages v
          WHERE v.taluka_id = a.taluka_id AND v.name_mr = a.name_mr
      );

    -- 5. Update existing matching rows
    UPDATE a
    SET a.sort_order = v.sort_order,
        a.is_active = 1
    FROM dbo.areas a
    INNER JOIN @Villages v
        ON a.taluka_id = v.taluka_id AND a.name_mr = v.name_mr;

    -- 6. Insert new rows
    INSERT INTO dbo.areas (taluka_id, name_mr, name_en, sort_order, is_active)
    SELECT v.taluka_id, v.name_mr, v.name_mr, v.sort_order, 1
    FROM @Villages v
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.areas a
        WHERE a.taluka_id = v.taluka_id AND a.name_mr = v.name_mr
    );

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

-- Verification query
SELECT t.name_mr AS Taluka, COUNT(*) AS ActiveVillageCount
FROM dbo.areas a
INNER JOIN dbo.talukas t ON a.taluka_id = t.id
WHERE a.is_active = 1
  AND t.name_mr IN (N'मंडणगड', N'दापोली')
GROUP BY t.name_mr;
GO
