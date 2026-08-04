1. TRX_JURNAL_CKPN
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[TRX_JURNAL_CKPN]    Script Date: 7/28/2026 4:36:52 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[TRX_JURNAL_CKPN](
	[JurnalID] [bigint] IDENTITY(1,1) NOT NULL,
	[RuleID] [int] NULL,
	[PeriodeLaporan] [varchar](12) NOT NULL,
	[AkunDebet] [varchar](50) NOT NULL,
	[AkunKredit] [varchar](50) NOT NULL,
	[Nominal] [decimal](20, 2) NOT NULL,
	[TanggalJurnal] [date] NOT NULL,
	[StatusPosting] [varchar](20) NOT NULL,
	[PostingReference] [varchar](100) NULL,
	[CreatedBy] [varchar](50) NOT NULL,
	[CreatedDate] [datetime] NOT NULL,
	[Cabang] [varchar](20) NULL,
	[Akad] [varchar](30) NULL,
	[KeteranganDebit] [varchar](500) NULL,
	[KeteranganKredit] [varchar](500) NULL,
 CONSTRAINT [PK__TRX_JURN__2849718D6B90ED43] PRIMARY KEY CLUSTERED 
(
	[JurnalID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[TRX_JURNAL_CKPN] ADD  CONSTRAINT [DF__TRX_JURNA__Statu__1F4E99FE]  DEFAULT ('DRAFT') FOR [StatusPosting]
GO

ALTER TABLE [dbo].[TRX_JURNAL_CKPN] ADD  CONSTRAINT [DF__TRX_JURNA__Creat__2042BE37]  DEFAULT (getdate()) FOR [CreatedDate]
GO

ALTER TABLE [dbo].[TRX_JURNAL_CKPN]  WITH CHECK ADD  CONSTRAINT [FK_Jurnal_Rule] FOREIGN KEY([RuleID])
REFERENCES [dbo].[GL_MAPPING_HEADER] ([RuleID])
GO

ALTER TABLE [dbo].[TRX_JURNAL_CKPN] CHECK CONSTRAINT [FK_Jurnal_Rule]
GO


2. GL_MAPPING_HEADER
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[GL_MAPPING_HEADER]    Script Date: 7/28/2026 4:37:58 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[GL_MAPPING_HEADER](
	[RuleID] [int] IDENTITY(1,1) NOT NULL,
	[RuleCode] [varchar](30) NOT NULL,
	[RuleName] [varchar](200) NOT NULL,
	[Description] [varchar](500) NULL,
	[GLDebitTemplate] [varchar](50) NOT NULL,
	[GLKreditTemplate] [varchar](50) NOT NULL,
	[ParameterCount] [int] NOT NULL,
	[Priority] [int] NOT NULL,
	[EffectiveDate] [date] NOT NULL,
	[ExpiredDate] [date] NULL,
	[IsActive] [bit] NOT NULL,
	[CreatedBy] [varchar](50) NOT NULL,
	[CreatedDate] [datetime] NOT NULL,
	[UpdatedBy] [varchar](50) NULL,
	[UpdatedDate] [datetime] NULL,
	[KodeJenisTransaksi] [varchar](20) NULL,
	[KeteranganDebit] [varchar](500) NULL,
	[KeteranganKredit] [varchar](500) NULL,
PRIMARY KEY CLUSTERED 
(
	[RuleID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY],
UNIQUE NONCLUSTERED 
(
	[RuleCode] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[GL_MAPPING_HEADER] ADD  DEFAULT ((0)) FOR [ParameterCount]
GO

ALTER TABLE [dbo].[GL_MAPPING_HEADER] ADD  DEFAULT ((100)) FOR [Priority]
GO

ALTER TABLE [dbo].[GL_MAPPING_HEADER] ADD  DEFAULT ((1)) FOR [IsActive]
GO

ALTER TABLE [dbo].[GL_MAPPING_HEADER] ADD  DEFAULT (getdate()) FOR [CreatedDate]
GO

ALTER TABLE [dbo].[GL_MAPPING_HEADER]  WITH CHECK ADD  CONSTRAINT [FK_GLHeader_JenisTransaksi] FOREIGN KEY([KodeJenisTransaksi])
REFERENCES [dbo].[REF_JENIS_TRANSAKSI_CKPN] ([KodeJenisTransaksi])
GO

ALTER TABLE [dbo].[GL_MAPPING_HEADER] CHECK CONSTRAINT [FK_GLHeader_JenisTransaksi]
GO


3. Ref_JenisAkad
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[Ref_JenisAkad]    Script Date: 7/28/2026 4:38:20 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Ref_JenisAkad](
	[SANDI] [varchar](10) NULL,
	[KETERANGAN] [varchar](255) NULL,
	[KEGOPR] [varchar](3) NULL,
	[KODEFORM] [varchar](20) NULL
) ON [PRIMARY]
GO


4. TRX_HASIL_PERHITUNGAN_ECL
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[TRX_HASIL_PERHITUNGAN_ECL]    Script Date: 7/28/2026 4:38:42 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[TRX_HASIL_PERHITUNGAN_ECL](
	[PerhitunganID] [bigint] IDENTITY(1,1) NOT NULL,
	[PeriodeLaporan] [varchar](12) NOT NULL,
	[No_rekening] [varchar](50) NOT NULL,
	[Stage] [varchar](10) NULL,
	[Segmen] [varchar](50) NULL,
	[Akad] [varchar](50) NULL,
	[Cabang] [varchar](50) NULL,
	[Produk] [varchar](50) NULL,
	[Kolektibilitas] [varchar](10) NULL,
	[Bucket] [varchar](10) NULL,
	[EAD] [decimal](20, 2) NULL,
	[PD] [decimal](9, 6) NULL,
	[LGD] [decimal](9, 6) NULL,
	[ECL] [decimal](20, 2) NULL,
	[StatusJurnal] [varchar](20) NULL,
	[CreatedDate] [datetime] NULL,
	[JenisTransaksi] [varchar](20) NULL,
 CONSTRAINT [PK__TRX_HASI__95AB1EBB0810C74C] PRIMARY KEY CLUSTERED 
(
	[PerhitunganID] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[TRX_HASIL_PERHITUNGAN_ECL] ADD  CONSTRAINT [DF__TRX_HASIL__Statu__1B7E091A]  DEFAULT ('BELUM_DIPROSES') FOR [StatusJurnal]
GO

ALTER TABLE [dbo].[TRX_HASIL_PERHITUNGAN_ECL] ADD  CONSTRAINT [DF__TRX_HASIL__Creat__1C722D53]  DEFAULT (getdate()) FOR [CreatedDate]
GO

ALTER TABLE [dbo].[TRX_HASIL_PERHITUNGAN_ECL]  WITH CHECK ADD  CONSTRAINT [FK_HasilECL_JenisTransaksi] FOREIGN KEY([JenisTransaksi])
REFERENCES [dbo].[REF_JENIS_TRANSAKSI_CKPN] ([KodeJenisTransaksi])
GO

ALTER TABLE [dbo].[TRX_HASIL_PERHITUNGAN_ECL] CHECK CONSTRAINT [FK_HasilECL_JenisTransaksi]
GO


5. Ref_NamaBank
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[Ref_NamaBank]    Script Date: 7/29/2026 8:46:33 AM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Ref_NamaBank](
	[SANDI] [varchar](255) NULL,
	[KETERANGAN] [varchar](255) NULL
) ON [PRIMARY]
GO


6. Ref_JenisValuta
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[Ref_JenisValuta]    Script Date: 7/29/2026 8:50:42 AM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Ref_JenisValuta](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[SANDI_REFERENSI] [varchar](5) NULL,
	[KETERANGAN] [varchar](255) NULL,
	[KEGOPR] [varchar](5) NULL,
	[KodeForm] [varchar](20) NULL,
 CONSTRAINT [PK_Ref_JenisValuta] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]
GO


7. Ref_JenisAkad
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[Ref_JenisAkad]    Script Date: 7/29/2026 9:20:52 AM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Ref_JenisAkad](
	[SANDI] [varchar](10) NULL,
	[KETERANGAN] [varchar](255) NULL,
	[KEGOPR] [varchar](3) NULL,
	[KODEFORM] [varchar](20) NULL
) ON [PRIMARY]
GO


8. Ref_CurrentDate
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[Ref_CurrentDate]    Script Date: 7/29/2026 4:42:00 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Ref_CurrentDate](
	[DateNow] [date] NOT NULL,
 CONSTRAINT [PK_Ref_CurrentDate] PRIMARY KEY CLUSTERED 
(
	[DateNow] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]
GO


9. segment
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[segment]    Script Date: 8/1/2026 10:28:25 AM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[segment](
	[id] [tinyint] NULL,
	[name] [varchar](50) NULL,
	[KEGOPR] [varchar](5) NULL,
	[KodeForm] [varchar](20) NULL,
	[NO_REFERENSI] [int] IDENTITY(1,1) NOT NULL,
	[rho] [float] NULL
) ON [PRIMARY]
GO


10. Ref_Agunan
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[Ref_Agunan]    Script Date: 8/1/2026 10:29:14 AM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Ref_Agunan](
	[tipeAgunan] [varchar](20) NOT NULL,
	[Keterangan] [varchar](255) NULL,
	[tipePenyusutan] [int] NULL,
	[usefull_lifetime] [int] NULL,
	[minimum_value] [decimal](7, 4) NULL,
	[jenisPengikatan] [varchar](3) NULL,
	[Nilai_Likuidasi] [float] NULL,
	[Haircut] [float] NULL,
	[Cost] [float] NULL,
	[KEGOPR] [varchar](5) NULL,
	[KodeForm] [varchar](20) NULL,
 CONSTRAINT [PK_Ref_Agunan] PRIMARY KEY CLUSTERED 
(
	[tipeAgunan] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[Ref_Agunan] ADD  CONSTRAINT [DF_Ref_Agunan_KEGOPR]  DEFAULT ('BUS') FOR [KEGOPR]
GO

ALTER TABLE [dbo].[Ref_Agunan] ADD  CONSTRAINT [DF_Ref_Agunan_KodeForm]  DEFAULT ('LGD') FOR [KodeForm]
GO

ALTER TABLE [dbo].[Ref_Agunan]  WITH NOCHECK ADD  CONSTRAINT [FK_Ref_Agunan_Ref_MetodePenyusutan] FOREIGN KEY([tipePenyusutan])
REFERENCES [dbo].[Ref_MetodePenyusutan] ([tipePenyusutan])
NOT FOR REPLICATION 
GO

ALTER TABLE [dbo].[Ref_Agunan] NOCHECK CONSTRAINT [FK_Ref_Agunan_Ref_MetodePenyusutan]
GO


11. Param_Vintage_Penalty
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[Param_Vintage_Penalty]    Script Date: 8/1/2026 10:29:41 AM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[Param_Vintage_Penalty](
	[jenis_agunan] [varchar](20) NULL,
	[bulan_min] [int] NULL,
	[bulan_max] [int] NULL,
	[persentase] [float] NULL
) ON [PRIMARY]
GO


12. LGD_Collateral_Recovery
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[LGD_Collateral_Recovery]    Script Date: 8/1/2026 2:29:25 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[LGD_Collateral_Recovery](
	[Tanggal_Laporan] [date] NULL,
	[Nomor_Rekening] [varchar](25) NULL,
	[CIF] [varchar](25) NULL,
	[Segmen] [varchar](255) NULL,
	[Jenis_Akad] [varchar](3) NULL,
	[Sebab_Macet] [varchar](2) NULL,
	[Baki_Debet] [float] NULL,
	[Nilai_Agunan] [float] NULL,
	[Discounted_Recovery] [float] NULL,
	[Nominal_Haircut] [float] NULL,
	[Nominal_Vintage] [float] NULL,
	[Nominal_Biaya] [float] NULL,
	[EffectiveCollateralValue] [float] NULL,
	[Net_Agunan] [float] NULL,
	[Haircut] [float] NULL,
	[Persentase_Vintage] [float] NULL,
	[Direct_Cost] [float] NULL
) ON [PRIMARY]
GO


13. ms_ecl_akad_parameter
USE [iPSAK71]
GO

/****** Object:  Table [dbo].[ms_ecl_akad_parameter]    Script Date: 8/1/2026 2:30:13 PM ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[ms_ecl_akad_parameter](
	[akad_code] [varchar](3) NOT NULL,
	[akad_name] [varchar](100) NOT NULL,
	[ead_method] [varchar](50) NULL,
	[default_ccf] [decimal](18, 4) NULL,
	[lgd_method] [varchar](250) NULL,
	[base_lgd_unsecured] [decimal](18, 4) NOT NULL,
	[sicr_qualitative_trigger] [varchar](50) NULL,
	[is_aktif] [bit] NOT NULL,
	[isnot_dain] [bit] NULL,
PRIMARY KEY CLUSTERED 
(
	[akad_code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON) ON [PRIMARY]
) ON [PRIMARY]
GO

ALTER TABLE [dbo].[ms_ecl_akad_parameter] ADD  DEFAULT ((1)) FOR [is_aktif]
GO


